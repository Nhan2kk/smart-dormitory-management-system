import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { MOCK_NOTIFICATIONS } from '../../mocks/notifications.mock'
import { NotificationStoreContext } from '../store/notification.store'
import type { NotificationStore } from '../../common/types'

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState(() =>
    MOCK_NOTIFICATIONS.map((item) => ({ ...item })),
  )
  const markAsRead = useCallback(
    (id: string) =>
      setNotifications((items) =>
        items.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      ),
    [],
  )
  const markAllAsRead = useCallback(
    () => setNotifications((items) => items.map((item) => ({ ...item, isRead: true }))),
    [],
  )
  const pushNotification = useCallback(
    (notification: Parameters<NotificationStore['pushNotification']>[0]) => {
      const newNotification = {
        ...notification,
        id: notification.id ?? crypto.randomUUID(),
        sentAt: notification.sentAt ?? new Date().toISOString(),
        isRead: notification.isRead ?? false,
      }
      setNotifications((items) => [newNotification, ...items])
    },
    [],
  )
  const value = useMemo(
    () => ({
      notifications,
      unreadCount: notifications.filter((item) => !item.isRead).length,
      markAsRead,
      markAllAsRead,
      pushNotification,
    }),
    [notifications, markAsRead, markAllAsRead, pushNotification],
  )
  return (
    <NotificationStoreContext.Provider value={value}>{children}</NotificationStoreContext.Provider>
  )
}
