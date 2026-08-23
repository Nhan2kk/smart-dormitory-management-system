import { createContext, useContext } from 'react'
import type { AuthApiResponse, AuthLoginInput, AuthSession, AuthUser } from '../../common/types'

export type AuthContextValue = {
  session: AuthSession | null
  user: AuthUser | null
  isAuthenticated: boolean
  login: (input: AuthLoginInput) => Promise<AuthApiResponse>
  logout: () => Promise<void>
  refresh: () => Promise<AuthApiResponse | null>
  setSession: (session: AuthSession | null) => void
}

export const AuthStoreContext = createContext<AuthContextValue | null>(null)

export function useAuthStore() {
  const context = useContext(AuthStoreContext)
  if (!context) throw new Error('useAuthStore must be used inside AuthProvider')
  return context
}
