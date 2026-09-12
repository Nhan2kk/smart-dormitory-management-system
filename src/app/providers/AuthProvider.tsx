import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  clearAuthSession,
  getAuthSession,
  setAuthSession,
  subscribeAuthSession,
} from '../auth/auth.session'
import { AuthStoreContext } from '../store/auth.store'
import type { AuthApiResponse, AuthSession, AuthLoginInput } from '../../common/types'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refresh as refreshRequest,
} from '../../features/auth/api/auth.api'

function toSession(response: AuthApiResponse, rememberMe: boolean): AuthSession {
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    rememberMe,
    user: response.user,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getAuthSession())

  useEffect(() => subscribeAuthSession(() => setSessionState(getAuthSession())), [])

  useEffect(() => {
    const currentSession = getAuthSession()
    if (!currentSession?.accessToken) return

    let cancelled = false
    void getCurrentUser(currentSession.accessToken)
      .then((user) => {
        if (!cancelled) {
          setAuthSession({ ...currentSession, user })
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (input: AuthLoginInput) => {
    const response = await loginRequest({ username: input.username, password: input.password })
    setAuthSession(toSession(response, input.rememberMe))
    return response
  }, [])

  const logout = useCallback(async () => {
    const currentSession = getAuthSession()
    try {
      if (currentSession?.refreshToken) {
        await logoutRequest(currentSession.refreshToken, currentSession.accessToken)
      }
    } catch {
      try {
        if (currentSession?.refreshToken) {
          const refreshed = await refreshRequest(currentSession.refreshToken)
          await logoutRequest(refreshed.refreshToken, refreshed.accessToken)
        }
      } catch {
        // The client session still needs to be cleared if the server is unavailable.
      }
    } finally {
      clearAuthSession()
    }
  }, [])

  const refresh = useCallback(async () => {
    const currentSession = getAuthSession()
    if (!currentSession?.refreshToken) return null

    const response = await refreshRequest(currentSession.refreshToken)
    setAuthSession(toSession(response, currentSession.rememberMe))
    return response
  }, [])

  const setSession = useCallback((nextSession: AuthSession | null) => {
    if (!nextSession) {
      clearAuthSession()
      return
    }
    setAuthSession(nextSession)
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.refreshToken),
      login,
      logout,
      refresh,
      setSession,
    }),
    [logout, login, refresh, session, setSession],
  )

  return <AuthStoreContext.Provider value={value}>{children}</AuthStoreContext.Provider>
}
