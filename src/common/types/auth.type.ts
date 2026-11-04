export type UserRole = 'ADMIN' | 'EMPLOYEE' | 'STUDENT'

export type AuthUser = {
  id: string
  username: string
  fullName: string
  email: string | null
  phone: string | null
  address: string | null
  gender: string | null
  birthDate: string | null
  role: UserRole
  permissions: string[]
  active: boolean
  createdAt: string
  studentCode?: string | null
  /** Ảnh đại diện trên Cloudinary; null/không có = hiển thị chữ cái đầu. */
  avatarUrl?: string | null
}

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

export type AuthSession = AuthTokens & {
  user: AuthUser
  rememberMe: boolean
}

export type AuthLoginInput = {
  username: string
  password: string
  rememberMe: boolean
}

export type AuthApiResponse = AuthTokens & {
  tokenType: string
  accessTokenExpiresInSeconds: number
  refreshTokenExpiresInSeconds: number
  user: AuthUser
}

export type PasswordResetStartResponse = {
  requestId: string
  maskedDestination: string
  expiresInSeconds: number
}

export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}
