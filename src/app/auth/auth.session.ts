import type { AuthSession } from '../../common/types'

const LOCAL_STORAGE_KEY = 'smart-dorm.auth'
const SESSION_STORAGE_KEY = 'smart-dorm.auth.session'

let currentSession: AuthSession | null = loadPersistedSession()
const listeners = new Set<() => void>()

function readStorage(key: string): AuthSession | null {
  const value = localStorage.getItem(key) ?? sessionStorage.getItem(key)
  if (!value) return null

  try {
    return JSON.parse(value) as AuthSession
  } catch {
    return null
  }
}

function loadPersistedSession(): AuthSession | null {
  return readStorage(LOCAL_STORAGE_KEY) ?? readStorage(SESSION_STORAGE_KEY)
}

function writeSession(session: AuthSession) {
  const serialized = JSON.stringify(session)
  if (session.rememberMe) {
    localStorage.setItem(LOCAL_STORAGE_KEY, serialized)
    sessionStorage.removeItem(SESSION_STORAGE_KEY)
    return
  }

  sessionStorage.setItem(SESSION_STORAGE_KEY, serialized)
  localStorage.removeItem(LOCAL_STORAGE_KEY)
}

function clearStorage() {
  localStorage.removeItem(LOCAL_STORAGE_KEY)
  sessionStorage.removeItem(SESSION_STORAGE_KEY)
}

function notify() {
  for (const listener of listeners) listener()
}

export function getAuthSession() {
  return currentSession
}

export function getAuthAccessToken() {
  return currentSession?.accessToken ?? null
}

export function getAuthRefreshToken() {
  return currentSession?.refreshToken ?? null
}

export function setAuthSession(session: AuthSession) {
  currentSession = session
  writeSession(session)
  notify()
}

export function clearAuthSession() {
  currentSession = null
  clearStorage()
  notify()
}

export function subscribeAuthSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
