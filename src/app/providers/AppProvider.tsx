import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AppStoreContext } from '../store'
import type { Toast } from '../../common/types'
import { ThemeProvider } from './ThemeProvider'
import { NotificationProvider } from './NotificationProvider'
import { IotRealtimeProvider } from './IotRealtimeProvider'
import { AuthProvider } from './AuthProvider'

export function AppProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const notify = useCallback(
    (message: string, type: Toast['type'] = 'success') =>
      setToast({ id: Date.now(), message, type }),
    [],
  )
  const dismissToast = useCallback(() => setToast(null), [])
  const value = useMemo(() => ({ toast, notify, dismissToast }), [toast, notify, dismissToast])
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
