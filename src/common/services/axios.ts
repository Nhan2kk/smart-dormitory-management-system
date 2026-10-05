import { clearAuthSession, getAuthSession, setAuthSession } from '../../app/auth/auth.session'
import { refreshAuthSession } from '../../features/auth/api/auth.api'
import { appConfig } from '../../config'
import type { ApiError, RequestOptions } from '../types'

let refreshPromise: ReturnType<typeof refreshAuthSession> | null = null

function refreshOnce(refreshToken: string) {
  if (!refreshPromise) {
    refreshPromise = refreshAuthSession(refreshToken).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

async function parseResponse<T>(response: Response, options: RequestOptions = {}): Promise<T> {
  if (response.ok && options.responseType === 'blob') return (await response.blob()) as T
  const contentType = response.headers.get('content-type') ?? ''
  const body = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '')

  if (!response.ok) {
    const message =
      response.status === 403
        ? 'common.requestForbidden'
        : response.status === 401
          ? 'common.sessionExpired'
          : body &&
              typeof body === 'object' &&
              'message' in body &&
              typeof body.message === 'string'
            ? body.message
            : `Yêu cầu thất bại (${response.status})`
    const error = new Error(message) as ApiError
    error.status = response.status
    if (body && typeof body === 'object') {
      if ('code' in body && typeof body.code === 'string') error.code = body.code
      if ('actionPath' in body && typeof body.actionPath === 'string') {
        error.actionPath = body.actionPath
      }
    }
    throw error
  }

  if (response.status === 204) return undefined as T
  return body as T
}

async function fetchWithRefresh<T>(
  path: string,
  options: RequestOptions,
  retry = true,
): Promise<T> {
  const session = getAuthSession()
  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = options.token ?? session?.accessToken
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${appConfig.apiUrl}${path}`, { ...options, headers })

  if (response.status === 401 && !retry) {
    clearAuthSession()
    throw new Error('common.sessionExpired')
  }

  if (response.status !== 401 || options.skipAuthRefresh || !retry || !session?.refreshToken) {
    return parseResponse<T>(response, options)
  }

  try {
    const refreshed = await refreshOnce(session.refreshToken)
    setAuthSession({ ...session, ...refreshed, rememberMe: session.rememberMe })
    return fetchWithRefresh<T>(path, { ...options, token: refreshed.accessToken }, false)
  } catch (error) {
    clearAuthSession()
    throw error instanceof Error ? error : new Error('common.sessionExpired')
  }
}

export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return fetchWithRefresh<T>(path, options)
}
