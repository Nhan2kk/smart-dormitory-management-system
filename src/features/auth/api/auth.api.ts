import { appConfig } from '../../../config'
import type { AuthApiResponse, AuthLoginInput } from '../../../common/types'

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === 'object' &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : `Yêu cầu thất bại (${response.status})`
    throw new Error(message)
  }

  return payload as T
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${appConfig.apiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonResponse<T>(response)
}

export function login(input: Omit<AuthLoginInput, 'rememberMe'>) {
  return postJson<AuthApiResponse>('/auth/login', input)
}

export function refresh(refreshToken: string) {
  return postJson<AuthApiResponse>('/auth/refresh', { refreshToken })
}

export async function refreshAuthSession(refreshToken: string) {
  return refresh(refreshToken)
}

export async function logout(refreshToken: string, accessToken: string) {
  const response = await fetch(`${appConfig.apiUrl}/auth/logout`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  })
  await parseJsonResponse<void>(response)
}
