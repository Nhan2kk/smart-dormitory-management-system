import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock3,
  Info,
  Megaphone,
  UserRound,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { Button } from '../../../common/components'
import type { SystemNotification } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import { kindPresentation } from '../utils/notification-presentation'
import { ROUTE_PATHS } from '../../../app/router/route.constants'

/** Hộp thoại xem chi tiết một thông báo: nội dung, thông tin chung, xác nhận đã đọc và mở trang liên quan. */
export function NotificationDetailDialog({
  notification,
  onAcknowledge,
  onClose,
}: {
  notification: SystemNotification
  onAcknowledge: (id: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { notify } = useAppStore()
  const navigate = useNavigate()
  const presentation = kindPresentation[notification.kind]
  const Icon = presentation.icon
  const formatDate = (value: string) => formatDateTime(value, { seconds: true })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('notifyInbox.details.title')}
      className="mobile-overlay fixed inset-0 z-[80] grid place-items-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="bg-surface border-app-border max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl border shadow-2xl">
        <header className="border-app-border flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-base font-semibold">{t('notifyInbox.details.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-app-muted interactive-muted grid h-9 w-9 place-items-center rounded-lg"
            aria-label={t('common.close')}
          >
            <X size={19} />
          </button>
        </header>
        <div className="app-scrollbar max-h-[calc(92vh-132px)] overflow-y-auto p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span
              className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${presentation.iconClass}`}
            >
              <Icon size={29} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`${presentation.labelClass} rounded-full px-2.5 py-1 text-[12px] font-semibold`}
                >
                  {t(`notifyInbox.kinds.${notification.kind}`)}
                </span>
                <span className="bg-surface-muted text-app-muted rounded-full px-2.5 py-1 text-[12px] font-semibold">
                  {t(`notifyInbox.sources.${notification.sourceType}`)}
                </span>
              </div>
              <h3 className="text-app mt-2 text-xl font-semibold">{notification.title}</h3>
              <p className="text-app-muted mt-2 flex items-center gap-2">
                <Clock3 size={15} /> {formatDate(notification.sentAt)}
              </p>
            </div>
            <div
              className={
                notification.isRead
                  ? 'soft-success rounded-xl px-4 py-3'
                  : 'soft-primary rounded-xl px-4 py-3'
              }
            >
              <p className="flex items-center gap-2 font-semibold">
                {notification.isRead ? <Check size={16} /> : <Info size={16} />}
                {t(notification.isRead ? 'notifyInbox.details.read' : 'notifyInbox.details.unread')}
              </p>
            </div>
          </div>

          <div className="border-app-border mt-5 border-t pt-5">
            <h4 className="text-app font-semibold">{t('notifyInbox.details.content')}</h4>
            <p className="text-app mt-3 text-sm leading-7 whitespace-pre-wrap">
              {notification.content}
            </p>
          </div>

          <div className="border-app-border mt-5 border-t pt-5">
            <h4 className="text-app font-semibold">{t('notifyInbox.details.general')}</h4>
            <dl className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-app-muted">{t('notifyInbox.details.priority')}</dt>
                <dd className="text-app mt-1 font-medium">
                  {t(`notifyInbox.priorities.${notification.priority}`)}
                </dd>
              </div>
              <div>
                <dt className="text-app-muted">{t('notifyInbox.details.sender')}</dt>
                <dd className="text-app mt-1 flex items-center gap-2 font-medium">
                  <UserRound size={15} />
                  {notification.createdByName ?? t('notifyInbox.details.automaticSystem')}
                </dd>
              </div>
              <div>
                <dt className="text-app-muted">{t('notifyInbox.details.source')}</dt>
                <dd className="text-app mt-1 flex items-center gap-2 font-medium">
                  <Megaphone size={15} /> {t(`notifyInbox.sources.${notification.sourceType}`)}
                </dd>
              </div>
              <div>
                <dt className="text-app-muted">{t('notifyInbox.details.sentAt')}</dt>
                <dd className="text-app mt-1 font-medium">{formatDate(notification.sentAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
        <footer className="border-app-border flex flex-wrap justify-end gap-2 border-t px-5 py-4">
          {notification.requiresAcknowledgement && !notification.acknowledgedAt && (
            <Button variant="secondary" onClick={() => onAcknowledge(notification.id)}>
              <span className="flex items-center gap-2">
                <CheckCheck size={16} /> {t('notifications.acknowledge')}
              </span>
            </Button>
          )}
          {notification.targetPath && (
            <Button
              variant="secondary"
              onClick={() => {
                const path = notification.targetPath!
                if (path === ROUTE_PATHS.chatNotification && user?.role === 'STUDENT') {
                  onClose()
                  void navigate(ROUTE_PATHS.studentSupportChat)
                  return
                }
                const permitted =
                  path.startsWith('/') &&
                  !path.startsWith('//') &&
                  (user?.role === 'STUDENT'
                    ? path.startsWith('/student/')
                    : !path.startsWith('/student/'))
                if (permitted) {
                  onClose()
                  void navigate(path)
                } else {
                  notify('Đường dẫn thông báo không dành cho tài khoản này.', 'warning')
                }
              }}
            >
              <span className="flex items-center gap-2">
                <ArrowUpRight size={16} /> {t('notifications.open')}
              </span>
            </Button>
          )}
          <Button onClick={onClose}>{t('common.close')}</Button>
        </footer>
      </section>
    </div>
  )
}
