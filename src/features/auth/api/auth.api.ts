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

export async function login(input: Omit<AuthLoginInput, 'rememberMe'>) {
  if (appConfig.useMockData && input.username === 'student' && input.password === 'student') {
    return Promise.resolve<AuthApiResponse>({
      accessToken: 'mock-student-access-token',
      refreshToken: 'mock-student-refresh-token',
      tokenType: 'Bearer',
      accessTokenExpiresInSeconds: 3600,
      refreshTokenExpiresInSeconds: 86400,
      user: {
        id: 'student-id-1',
        username: 'student',
        fullName: 'Nguyễn Văn Sinh Viên',
        email: 'student@example.com',
        phone: '0123456789',
        address: 'Hà Nội',
        gender: 'Nam',
        birthDate: '2000-01-01',
        role: 'STUDENT',
        permissions: [],
        active: true,
        createdAt: new Date().toISOString(),
      },
    })
  }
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
