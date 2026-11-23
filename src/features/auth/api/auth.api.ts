import { appConfig } from '../../../config'
import { parseHttpResponse } from '../../../common/services/http-response'
import type {
  ApiError,
  AuthApiResponse,
  AuthLoginInput,
  ChangePasswordInput,
  PasswordResetStartResponse,
} from '../../../common/types'

async function parseJsonResponse<T>(response: Response): Promise<T> {
  return parseHttpResponse<T>(response)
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
        permissions: [
          'bang_dieu_khien.xem',
          'sinh_vien.xem',
          'sinh_vien.cap_nhat',
          'phong.xem',
          'ho_so_cu_tru.xem',
          'dang_ky.xem',
          'nhan_phong.xem',
          'chuyen_phong.xem',
          'tra_phong.xem',
          'bao_tri.xem',
          'thong_bao.xem',
          'hoa_don.xem',
          'noi_quy.xem',
        ],
        active: true,
        createdAt: new Date().toISOString(),
      },
    })
  }
  return postJson<AuthApiResponse>('/auth/login', input)
}

/**
 * Đổi refresh token lấy access token mới. Refresh token hết hạn/không hợp lệ (401) thì báo phiên đăng
 * nhập đã hết hạn, yêu cầu đăng nhập lại, thay vì hiện nguyên lỗi kỹ thuật của server.
 */
export async function refresh(refreshToken: string) {
  try {
    return await postJson<AuthApiResponse>('/auth/refresh', { refreshToken })
  } catch (error) {
    if ((error as ApiError).status !== 401) throw error
    const expired = new Error('common.sessionExpired') as ApiError
    expired.status = 401
    throw expired
  }
}

export async function refreshAuthSession(refreshToken: string) {
  return refresh(refreshToken)
}

export async function getCurrentUser(accessToken: string) {
  const response = await fetch(`${appConfig.apiUrl}/auth/session`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })
  return parseJsonResponse<AuthApiResponse['user']>(response)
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

/** Gửi mã đặt lại mật khẩu; server kiểm tra email đúng là email của tài khoản `username` rồi mới gửi. */
export function requestPasswordReset(username: string, email: string) {
  return postJson<PasswordResetStartResponse>('/auth/password-reset/request', { username, email })
}

export function confirmPasswordReset(input: {
  requestId: string
  otp: string
  newPassword: string
  confirmPassword: string
}) {
  return postJson<void>('/auth/password-reset/confirm', input)
}

export async function changePassword(input: ChangePasswordInput, accessToken: string) {
  const response = await fetch(`${appConfig.apiUrl}/auth/change-password`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })
  await parseJsonResponse<void>(response)
}
