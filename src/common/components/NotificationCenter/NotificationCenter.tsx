import { TabButton } from '../Tabs'
// Lucian UX/UI Prompt #074 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#074
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  CheckCheck,
  Info,
  ShieldAlert,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NotificationCenterProps } from '../../types'
import { useNow } from '../../hooks/useNow'
import { formatNotificationTime } from '../../utils/relativeTime'
import './NotificationCenter.css'

/** Delay between unread dots clearing one by one after "mark all read". */
const MARK_ALL_STAGGER_MS = 110

const kindStyles = {
  info: 'soft-secondary',
  success: 'soft-success',
  warning: 'soft-warning',
  danger: 'soft-danger',
  system: 'soft-primary',
  chat: 'soft-primary',
}
const kindIcons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: ShieldAlert,
  system: Wrench,
  chat: Bell,
}

type NotificationTab = 'all' | 'unread'

export function NotificationCenter({
  notifications,
  unreadCount,
  onSelect,
  onMarkAllAsRead,
  onAcknowledge,
  loading = false,
  socketConnected = false,
}: NotificationCenterProps) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  // Nhãn "… giây/phút trước" chạy theo đồng hồ khi bảng thông báo đang mở.
  const now = useNow(10_000, open)
  const [tab, setTab] = useState<NotificationTab>('all')
  // Ids already marked read on the server whose dot is still waiting for its stagger slot.
  const [staggered, setStaggered] = useState<Set<string>>(() => new Set())
  const rootRef = useRef<HTMLDivElement>(null)
  const bellRef = useRef<HTMLButtonElement>(null)
  const badgeRef = useRef<HTMLSpanElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const seenIds = useRef<Set<string> | null>(null)
  const previousUnread = useRef(unreadCount)
  const timers = useRef<number[]>([])

  const isUnread = (id: string, isRead: boolean) => !isRead || staggered.has(id)
  const displayedUnread = notifications.filter((item) => isUnread(item.id, item.isRead)).length

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  // A new notification rings the bell and pops the badge.
  useEffect(() => {
    const increased = unreadCount > previousUnread.current
    previousUnread.current = unreadCount
    if (!increased || loading) return
    const bell = bellRef.current
    if (bell) {
      bell.classList.remove('ring')
      void bell.offsetWidth
      bell.classList.add('ring')
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      badgeRef.current?.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }],
        { duration: 450, easing: 'cubic-bezier(.34,1.5,.64,1)' },
      )
    }
  }, [unreadCount, loading])

  // Rows that arrive above the previously newest one push in at the top of the list.
  useLayoutEffect(() => {
    if (!seenIds.current) {
      if (notifications.length > 0) seenIds.current = new Set(notifications.map((item) => item.id))
      return
    }
    const seen = seenIds.current
    const firstSeenIndex = notifications.findIndex((item) => seen.has(item.id))
    notifications.forEach((item, index) => {
      if (seen.has(item.id)) return
      seen.add(item.id)
      if (firstSeenIndex !== -1 && index > firstSeenIndex) return
      const row = listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(item.id)}"]`)
      if (!row) return
      row.classList.add('new')
      void row.offsetWidth
      row.classList.remove('new')
    })
  }, [notifications])

  const markAllAsRead = () => {
    const unreadIds = notifications.filter((item) => !item.isRead).map((item) => item.id)
    if (unreadIds.length === 0) return
    setStaggered(new Set(unreadIds))
    unreadIds.forEach((id, index) => {
      timers.current.push(
        window.setTimeout(
          () =>
            setStaggered((current) => {
              const next = new Set(current)
              next.delete(id)
              return next
            }),
          (index + 1) * MARK_ALL_STAGGER_MS,
        ),
      )
    })
    onMarkAllAsRead()
  }

  return (
    <div
      ref={rootRef}
      className={`u074 ${open ? '' : 'is-closed'}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          bellRef.current?.focus()
        }
      }}
    >
      <button
        ref={bellRef}
        type="button"
        aria-label={t('notifications.bellLabel', { count: unreadCount })}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onAnimationEnd={(event) => event.currentTarget.classList.remove('ring')}
        className="u074-bell text-app-muted interactive-muted relative rounded-lg p-2"
      >
        <Bell size={19} aria-hidden="true" />
        <span
          ref={badgeRef}
          className={`u074-badge ${displayedUnread > 0 ? '' : 'zero'}`}
          aria-hidden="true"
        >
          {displayedUnread > 9 ? '9+' : displayedUnread}
        </span>
      </button>

      <section className="u074-pan" aria-label={t('notifications.title')} inert={!open}>
        <header className="u074-head">
          <div className="flex items-center gap-2">
            <h2 className="text-app text-sm font-semibold">{t('notifications.title')}</h2>
            <span
              className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-success' : 'bg-app-muted'}`}
              title={t(
                socketConnected
                  ? 'notifications.realtimeConnected'
                  : 'notifications.realtimeDisconnected',
              )}
            />
          </div>
          <p className="text-app-muted mt-0.5 text-[13px]">
            {t('notifications.unread', { count: unreadCount })}
          </p>
        </header>
        <div className="u074-ph" role="tablist" aria-label={t('notifications.tabsLabel')}>
          {(['all', 'unread'] as const).map((value) => (
            <TabButton
              key={value}
              active={tab === value}
              type="button"
              onClick={() => setTab(value)}
            >
              {t(value === 'all' ? 'notifications.tabAll' : 'notifications.tabUnread')}
            </TabButton>
          ))}
          <button
            className="u074-all"
            type="button"
            disabled={unreadCount === 0}
            onClick={markAllAsRead}
          >
            <CheckCheck size={15} aria-hidden="true" />
            {t('notifications.markAll')}
          </button>
        </div>
        {loading && notifications.length === 0 ? (
          <div className="text-app-muted p-5 text-center text-sm">{t('notifications.loading')}</div>
        ) : notifications.length === 0 ? (
          <div className="text-app-muted p-5 text-center text-sm">{t('notifications.empty')}</div>
        ) : (
          <ul ref={listRef} className="u074-list app-scrollbar" aria-live="polite">
            {notifications.map((notification) => {
              const Icon = kindIcons[notification.kind]
              const unread = isUnread(notification.id, notification.isRead)
              const selectNotification = () => {
                onSelect(notification)
                if (notification.targetPath) setOpen(false)
              }
              return (
                <li
                  key={notification.id}
                  data-id={notification.id}
                  className={`u074-it ${tab === 'unread' && !unread ? 'hide' : ''}`}
                >
                  <div>
                    <div className={`u074-row ${unread ? '' : 'read'}`}>
                      <button type="button" onClick={selectNotification} className="u074-main">
                        <span
                          className={`u074-av ${kindStyles[notification.kind]}`}
                          aria-hidden="true"
                        >
                          <Icon size={16} />
                        </span>
                        <span className="u074-tx">
                          <span className="u074-title line-clamp-2">{notification.title}</span>
                          <span className="line-clamp-2">{notification.content}</span>
                          {unread && (
                            <span className="sr-only">{t('notifications.tabUnread')}</span>
                          )}
                        </span>
                        <span className="u074-dot" aria-hidden="true" />
                      </button>
                      <div className="u074-meta">
                        <time className="shrink-0 whitespace-nowrap" dateTime={notification.sentAt}>
                          {formatNotificationTime(notification.sentAt, i18n.resolvedLanguage, now)}
                        </time>
                        <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
                          {notification.requiresAcknowledgement && !notification.acknowledgedAt && (
                            <button
                              type="button"
                              onClick={() => onAcknowledge(notification.id)}
                              className="u074-action soft-success shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[12px] font-semibold"
                            >
                              {t('notifications.acknowledge')}
                            </button>
                          )}
                          {notification.acknowledgedAt && (
                            <span className="text-success whitespace-nowrap text-[12px] font-semibold">
                              {t('notifications.acknowledged')}
                            </span>
                          )}
                          {notification.targetPath && (
                            <button
                              type="button"
                              onClick={selectNotification}
                              className="u074-action text-primary inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md py-1 text-[12px] font-semibold"
                            >
                              {t('notifications.open')}
                              <ArrowUpRight size={12} className="shrink-0" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
