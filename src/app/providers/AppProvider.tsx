import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppStoreContext } from '../store'
import type { Toast, ToastLeaveDirection } from '../../common/types'
import { ThemeProvider } from './ThemeProvider'
import { NotificationProvider } from './NotificationProvider'
import { IotRealtimeProvider } from './IotRealtimeProvider'
import { AuthProvider } from './AuthProvider'

/** Time a dismissed toast stays mounted so its leave transition can finish. */
const TOAST_LEAVE_MS = 450

export function AppProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const sequence = useRef(0)
  const notify = useCallback((message: string, type: Toast['type'] = 'success') => {
    sequence.current += 1
    const id = sequence.current
    setToasts((current) => [{ id, message, type }, ...current])
  }, [])
  const dismissToast = useCallback((id: number, direction?: ToastLeaveDirection) => {
    setToasts((current) =>
      current.map((toast) =>
        toast.id === id && !toast.leaving
          ? { ...toast, leaving: true, leaveDirection: direction }
          : toast,
      ),
    )
    window.setTimeout(
      () => setToasts((current) => current.filter((toast) => toast.id !== id)),
      TOAST_LEAVE_MS,
    )
  }, [])
  const value = useMemo(() => ({ toasts, notify, dismissToast }), [toasts, notify, dismissToast])
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppStoreContext.Provider value={value}>
          <NotificationProvider>
            <IotRealtimeProvider>{children}</IotRealtimeProvider>
          </NotificationProvider>
        </AppStoreContext.Provider>
      </ThemeProvider>
    </AuthProvider>
  )
}
