import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { NotifyApiResponse, SystemNotification } from '../../common/types'
import {
  connectNotifySocket,
  notifyApi,
} from '../../features/notifications/api/notification.api.gateway'
import { useAuthStore } from '../store/auth.store'
import { NotificationStoreContext } from '../store/notification.store'

function toNotification(value: NotifyApiResponse): SystemNotification {
  return {
    id: value.id,
    title: value.title,
    content: value.content,
    sentAt: value.createdAt,
    isRead: value.readAt !== null,
    kind: value.kind.toLowerCase() as SystemNotification['kind'],
    priority: value.priority,
    sourceType: value.sourceType,
    sourceId: value.sourceId,
    createdById: value.createdById,
    createdByName: value.createdByName,
    requiresAcknowledgement: value.requiresAcknowledgement,
    acknowledgedAt: value.acknowledgedAt,
    targetPath: value.targetPath ?? undefined,
  }
}

function upsert(items: SystemNotification[], incoming: SystemNotification) {
  const next = [incoming, ...items.filter((item) => item.id !== incoming.id)]
  return next.sort((left, right) => Date.parse(right.sentAt) - Date.parse(left.sentAt))
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { session } = useAuthStore()
  const [notifications, setNotifications] = useState<SystemNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [socketConnected, setSocketConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const notificationsRef = useRef<SystemNotification[]>([])

  useEffect(() => {
    notificationsRef.current = notifications
  }, [notifications])

  const reload = useCallback(async () => {
    if (!session) {
      notificationsRef.current = []
      setNotifications([])
      setUnreadCount(0)
      return
    }
    setLoading(true)
    try {
      const [inbox, unread] = await Promise.all([
        notifyApi.getMine(0, 100),
        notifyApi.getUnreadCount(),
      ])
      const loaded = inbox.content.map(toNotification)
      notificationsRef.current = loaded
      setNotifications(loaded)
      setUnreadCount(unread.unreadCount)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải notify')
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0)
    return () => window.clearTimeout(timer)
  }, [reload])

  useEffect(() => {
    if (!session?.accessToken) {
      return
    }
    return connectNotifySocket(session.accessToken, {
      onConnected: setSocketConnected,
      onReconnect: () => void reload(),
      onNotify: (value) => {
        const incoming = toNotification(value)
        const existed = notificationsRef.current.some((item) => item.id === incoming.id)
        const next = upsert(notificationsRef.current, incoming)
        notificationsRef.current = next
        setNotifications(next)
        if (!existed && !incoming.isRead) setUnreadCount((count) => count + 1)
      },
    })
  }, [reload, session?.accessToken])

  const markAsRead = useCallback(
    async (id: string) => {
      const current = notifications.find((item) => item.id === id)
      if (!current || current.isRead) return
      setNotifications((items) =>
        items.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      )
      setUnreadCount((count) => Math.max(0, count - 1))
      try {
        const updated = toNotification(await notifyApi.markAsRead(id))
        setNotifications((items) => upsert(items, updated))
        setError(null)
      } catch (caught) {
        setNotifications((items) =>
          items.map((item) => (item.id === id ? { ...item, isRead: false } : item)),
        )
        setUnreadCount((count) => count + 1)
        setError(caught instanceof Error ? caught.message : 'Không thể đánh dấu đã đọc')
      }
    },
    [notifications],
  )

  const markAllAsRead = useCallback(async () => {
    const previous = notifications
    const previousCount = unreadCount
    setNotifications((items) => items.map((item) => ({ ...item, isRead: true })))
    setUnreadCount(0)
    try {
      await notifyApi.markAllAsRead()
      setError(null)
    } catch (caught) {
      setNotifications(previous)
      setUnreadCount(previousCount)
      setError(caught instanceof Error ? caught.message : 'Không thể đánh dấu tất cả đã đọc')
    }
  }, [notifications, unreadCount])

  const acknowledge = useCallback(async (id: string) => {
    try {
      const updated = toNotification(await notifyApi.acknowledge(id))
      const old = notificationsRef.current.find((item) => item.id === id)
      const next = upsert(notificationsRef.current, updated)
      notificationsRef.current = next
      setNotifications(next)
      if (old && !old.isRead && updated.isRead) {
        setUnreadCount((count) => Math.max(0, count - 1))
      }
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể xác nhận notify')
    }
  }, [])

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      socketConnected,
      error,
      reload,
      markAsRead,
      markAllAsRead,
      acknowledge,
    }),
    [
      acknowledge,
      error,
      loading,
      markAllAsRead,
      markAsRead,
      notifications,
      reload,
      socketConnected,
      unreadCount,
    ],
  )

  return (
    <NotificationStoreContext.Provider value={value}>{children}</NotificationStoreContext.Provider>
  )
}
