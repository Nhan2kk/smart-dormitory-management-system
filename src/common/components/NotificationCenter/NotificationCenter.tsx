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
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NotificationCenterProps } from '../../types'
import { formatNotificationTime } from '../../utils/relativeTime'

const kindStyles = {
  info: 'soft-secondary',
  success: 'soft-success',
  warning: 'soft-warning',
  danger: 'soft-danger',
  system: 'soft-primary',
}
const kindIcons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: ShieldAlert,
  system: Wrench,
}

export function NotificationCenter({
  notifications,
  unreadCount,
  onSelect,
  onMarkAllAsRead,
  onAcknowledge,
  loading = false,
  socketConnected = false,
  error = null,
}: NotificationCenterProps) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={t('common.notifications')}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="text-app-muted interactive-muted relative rounded-lg p-2"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="bg-danger text-on-primary absolute -top-0.5 -right-0.5 grid min-h-4 min-w-4 place-items-center rounded-full px-1 text-[13px] font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          className="surface-card absolute right-0 top-12 z-50 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-xl"
          aria-label={t('notifications.title')}
        >
          <header className="border-app-border flex items-center justify-between border-b px-4 py-3">
            <div>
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
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-primary interactive-muted flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold"
              >
                <CheckCheck size={15} />
                {t('notifications.markAll')}
              </button>
            )}
          </header>
          <div className="app-scrollbar max-h-[480px] overflow-y-auto">
            {error && (
              <div className="soft-danger border-app-border border-b px-4 py-2 text-[13px]">
                {error}
              </div>
            )}
            {loading && notifications.length === 0 ? (
              <div className="text-app-muted p-5 text-center text-sm">
                {t('notifications.loading')}
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-app-muted p-5 text-center text-sm">
                {t('notifications.empty')}
              </div>
            ) : (
              notifications.map((notification) => {
                const Icon = kindIcons[notification.kind]
                return (
                  <button
                    type="button"
                    key={notification.id}
                    onClick={() => {
                      onSelect(notification)
                      if (notification.targetPath) setOpen(false)
                    }}
                    className={`border-app-border interactive-muted flex w-full gap-3 border-b px-4 py-4 text-left last:border-b-0 ${notification.isRead ? '' : 'bg-surface-muted'}`}
                  >
                    <div
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${kindStyles[notification.kind]}`}
                    >
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <h3
                          className={`text-app flex-1 text-sm ${notification.isRead ? 'font-medium' : 'font-bold'}`}
                        >
                          {notification.title}
                        </h3>
                        {!notification.isRead && (
                          <span className="bg-primary mt-1.5 h-2 w-2 shrink-0 rounded-full" />
                        )}
                      </div>
                      <p className="text-app-muted mt-1 line-clamp-2 text-[13px] leading-5">
                        {notification.content}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <time className="text-app-muted text-[13px]" dateTime={notification.sentAt}>
                          {formatNotificationTime(notification.sentAt, i18n.resolvedLanguage)}
                        </time>
                        <span className="flex items-center gap-2">
                          {notification.requiresAcknowledgement &&
                            !notification.acknowledgedAt && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  onAcknowledge(notification.id)
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault()
                                    event.stopPropagation()
                                    onAcknowledge(notification.id)
                                  }
                                }}
                                className="soft-success rounded-md px-2 py-1 text-[13px] font-semibold"
                              >
                                {t('notifications.acknowledge')}
                              </span>
                            )}
                          {notification.acknowledgedAt && (
                            <span className="text-success text-[13px] font-semibold">
                              {t('notifications.acknowledged')}
                            </span>
                          )}
                          {notification.targetPath && (
                            <span className="text-primary flex items-center gap-1 text-[13px] font-semibold">
                              {t('notifications.open')}
                              <ArrowUpRight size={12} />
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </section>
      )}
    </div>
  )
}
