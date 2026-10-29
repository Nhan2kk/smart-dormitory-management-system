import { clearAuthSession, getAuthSession, setAuthSession } from '../../app/auth/auth.session'
import { refreshAuthSession } from '../../features/auth/api/auth.api'
import { appConfig } from '../../config'
import type { RequestOptions } from '../types'
import { invalidRefreshCredentials, parseHttpResponse } from './http-response'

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
  return parseHttpResponse<T>(response, {
    responseType: options.responseType,
    translateAuthErrors: true,
  })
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

  let refreshed: Awaited<ReturnType<typeof refreshOnce>>
  try {
    refreshed = await refreshOnce(session.refreshToken)
  } catch (error) {
    if (invalidRefreshCredentials(error)) clearAuthSession()
    throw error instanceof Error ? error : new Error('common.sessionExpired')
  }
  setAuthSession({ ...session, ...refreshed, rememberMe: session.rememberMe })
  // Errors from the retried business request (including 429/503) do not invalidate a refreshed session.
  return fetchWithRefresh<T>(path, { ...options, token: refreshed.accessToken }, false)
}

export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return fetchWithRefresh<T>(path, options)
}
