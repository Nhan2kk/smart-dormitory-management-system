import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { NotifyApiResponse, SystemNotification } from '../../common/types'
import { localizeSystemText } from '../../common/utils/system-text'
import {
  connectNotifySocket,
  notifyApi,
} from '../../features/notifications/api/notification.api.gateway'
import { useAppStore } from '../store'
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
  const { session, refresh } = useAuthStore()
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [notifications, setNotifications] = useState<SystemNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [socketConnected, setSocketConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nextPage, setNextPage] = useState<number | null>(null)
  const [lastIncoming, setLastIncoming] = useState<SystemNotification | null>(null)
  const notificationsRef = useRef<SystemNotification[]>([])

  useEffect(() => {
    notificationsRef.current = notifications
  }, [notifications])

  // Lỗi tải / cập nhật thông báo báo bằng toast (không hiện dải lỗi trong chuông hay hộp thư).
  useEffect(() => {
    if (error) notify(localizeSystemText(error, t), 'error')
  }, [error, notify, t])

  const reload = useCallback(async () => {
    if (!session) {
      notificationsRef.current = []
      setNotifications([])
      setUnreadCount(0)
      setNextPage(null)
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
      setNextPage(inbox.last ? null : 1)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải notify')
    } finally {
      setLoading(false)
    }
  }, [session])

  const loadMore = useCallback(async () => {
    if (nextPage === null || loading) return
    setLoading(true)
    try {
      const inbox = await notifyApi.getMine(nextPage, 100)
      const next = inbox.content.map(toNotification).reduce(upsert, notificationsRef.current)
      notificationsRef.current = next
      setNotifications(next)
      setNextPage(inbox.last ? null : nextPage + 1)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải thêm thông báo')
    } finally {
      setLoading(false)
    }
  }, [loading, nextPage])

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
      onAuthError: () => {
        void refresh().catch(() => undefined)
      },
      onNotify: (value) => {
        const incoming = toNotification(value)
        const existed = notificationsRef.current.some((item) => item.id === incoming.id)
        const next = upsert(notificationsRef.current, incoming)
        notificationsRef.current = next
        setNotifications(next)
        if (!existed && !incoming.isRead) setUnreadCount((count) => count + 1)
        if (!existed) setLastIncoming(incoming)
      },
    })
  }, [refresh, reload, session?.accessToken])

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

  // Thông báo do hệ thống sinh ra được lưu bằng tiếng Việt; dựng lại theo ngôn ngữ đang chọn.
  const localizedNotifications = useMemo(
    () =>
      notifications.map((item) =>
        item.sourceType === 'SYSTEM'
          ? {
              ...item,
              title: localizeSystemText(item.title, t),
              content: localizeSystemText(item.content, t),
            }
          : item,
      ),
    [notifications, t],
  )

  const value = useMemo(
    () => ({
      notifications: localizedNotifications,
      lastIncoming,
      unreadCount,
      loading,
      socketConnected,
      error,
      reload,
      hasMore: nextPage !== null,
      loadMore,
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
      lastIncoming,
      localizedNotifications,
      reload,
      nextPage,
      loadMore,
      socketConnected,
      unreadCount,
    ],
  )

  return (
    <NotificationStoreContext.Provider value={value}>{children}</NotificationStoreContext.Provider>
  )
}
