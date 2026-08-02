import { createContext, useContext } from 'react'
import type { NotificationStore } from '../../common/types'
export const NotificationStoreContext = createContext<NotificationStore | null>(null)
export function useNotificationStore() {
  const context = useContext(NotificationStoreContext)
  if (!context) throw new Error('useNotificationStore must be used inside NotificationProvider')
  return context
}
