import {
  ArrowUpRight,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Info,
  Megaphone,
  Search,
  ShieldAlert,
  TriangleAlert,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useNotificationStore } from '../../../app/store/notification.store'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PageSkeleton,
  Pagination,
  Skeleton,
  SkeletonList,
} from '../../../common/components'
import type { NotificationKind, SystemNotification } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'

type InboxFilter = 'all' | 'unread' | 'important' | 'system' | 'announcement' | 'manual'
type SortOrder = 'newest' | 'oldest'

const FILTERS: InboxFilter[] = ['all', 'unread', 'important', 'system', 'announcement', 'manual']

const kindPresentation: Record<
  NotificationKind,
  { icon: typeof Info; iconClass: string; labelClass: string }
> = {
  info: { icon: Info, iconClass: 'soft-primary', labelClass: 'soft-primary' },
  success: { icon: CheckCircle2, iconClass: 'soft-success', labelClass: 'soft-success' },
  warning: { icon: TriangleAlert, iconClass: 'soft-warning', labelClass: 'soft-warning' },
  danger: { icon: ShieldAlert, iconClass: 'soft-danger', labelClass: 'soft-danger' },
  system: { icon: Wrench, iconClass: 'soft-secondary', labelClass: 'soft-secondary' },
}

function matchesFilter(item: SystemNotification, filter: InboxFilter) {
  if (filter === 'unread') return !item.isRead
  if (filter === 'important') return item.priority === 'IMPORTANT' || item.priority === 'URGENT'
  if (filter === 'system') return item.sourceType === 'SYSTEM'
  if (filter === 'announcement') return item.sourceType === 'ANNOUNCEMENT'
  if (filter === 'manual') return item.sourceType === 'MANUAL'
  return true
}

export function NotifyInboxPage() {
  const { user } = useAuthStore()
  const { notify } = useAppStore()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { notifications, loading, socketConnected, markAsRead, acknowledge, hasMore, loadMore } =
    useNotificationStore()
  const [filter, setFilter] = useState<InboxFilter>('all')
  const [sortOrder] = useState<SortOrder>('newest')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const counts = useMemo(
    () => ({
      all: notifications.length,
      unread: notifications.filter((item) => !item.isRead).length,
      important: notifications.filter(
        (item) => item.priority === 'IMPORTANT' || item.priority === 'URGENT',
      ).length,
      system: notifications.filter((item) => item.sourceType === 'SYSTEM').length,
      announcement: notifications.filter((item) => item.sourceType === 'ANNOUNCEMENT').length,
      manual: notifications.filter((item) => item.sourceType === 'MANUAL').length,
    }),
    [notifications],
  )

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase(locale)
    return notifications
      .filter((item) => matchesFilter(item, filter))
      .filter(
        (item) =>
          !keyword ||
          item.title.toLocaleLowerCase(locale).includes(keyword) ||
          item.content.toLocaleLowerCase(locale).includes(keyword) ||
          item.createdByName?.toLocaleLowerCase(locale).includes(keyword),
      )
      .sort((left, right) => {
        const difference = Date.parse(right.sentAt) - Date.parse(left.sentAt)
        return sortOrder === 'newest' ? difference : -difference
      })
  }, [filter, locale, notifications, search, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visibleItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const selected = selectedId
    ? (notifications.find((notification) => notification.id === selectedId) ?? null)
    : null

  const openNotification = (notification: SystemNotification) => {
    setSelectedId(notification.id)
    if (!notification.isRead) void markAsRead(notification.id)
  }

  const formatDate = (value: string, includeSeconds = false) =>
    formatDateTime(value, { seconds: includeSeconds })

  // Chưa có thông báo nào và đang tải: cả trang là khung chờ (ô tìm kiếm, bộ lọc, danh sách, phân trang).
  if (loading && notifications.length === 0)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
        <header className="flex h-14 shrink-0 items-center">
          <h1 className="text-app text-[24px] font-semibold">{t('notifyInbox.title')}</h1>
        </header>
        <div className="flex shrink-0 flex-wrap gap-3 lg:flex-nowrap">
          <Skeleton className="h-10 min-w-0 flex-1 basis-full rounded-xl lg:max-w-md lg:basis-auto" />
          <div className="flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-24 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <SkeletonList items={8} className="min-h-0 flex-1 rounded-b-none" />
          <div className="border-app-border bg-surface flex shrink-0 items-center justify-between rounded-b-xl border border-t-0 p-3">
            <div className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-16 rounded-lg" />
            </div>
            <Skeleton className="h-3.5 w-32" />
          </div>
        </div>
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex h-14 shrink-0 items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-app text-[24px] font-semibold">{t('notifyInbox.title')}</h1>
            <span
              className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-success' : 'bg-app-border'}`}
              title={t(
                socketConnected
                  ? 'notifications.realtimeConnected'
                  : 'notifications.realtimeDisconnected',
              )}
            />
          </div>
        </div>
      </header>

      <div className="flex shrink-0 flex-wrap gap-3 lg:flex-nowrap">
        <label className="focus-group border-app-border bg-surface flex h-10 min-w-0 flex-1 basis-full items-center rounded-xl border px-3 shadow-sm lg:max-w-md lg:basis-auto">
          <Search className="text-app-muted shrink-0" size={17} />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder={t('notifyInbox.search')}
            className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
          />
        </label>

        <nav className="app-scrollbar flex min-w-0 gap-2 overflow-x-auto">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setFilter(value)
                setPage(1)
              }}
              className={`border-app-border h-10 shrink-0 rounded-lg border px-4 font-semibold transition ${filter === value ? 'border-primary bg-primary/10 text-primary' : 'bg-surface text-app-muted interactive-muted'}`}
            >
              {t(`notifyInbox.filters.${value}`)} ({counts[value]})
            </button>
          ))}
        </nav>
      </div>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border shadow-sm">
        <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto">
          {visibleItems.length === 0 ? (
            <div className="py-16 text-center">
              <BellRing className="text-app-muted mx-auto" size={34} />
              <p className="text-app mt-3 font-semibold">{t('notifyInbox.emptyTitle')}</p>
              <p className="text-app-muted mt-1">{t('notifyInbox.emptyDescription')}</p>
            </div>
          ) : (
            visibleItems.map((notification) => {
              const presentation = kindPresentation[notification.kind]
              const Icon = presentation.icon
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => openNotification(notification)}
                  className={`border-app-border interactive-muted flex w-full items-center gap-3 border-b px-4 py-3 text-left last:border-0 ${notification.isRead ? '' : 'bg-primary/[0.045]'}`}
                >
                  <span className="w-2 shrink-0">
                    {!notification.isRead && (
                      <span className="bg-primary block h-2 w-2 rounded-full" />
                    )}
                  </span>
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${presentation.iconClass}`}
                  >
                    <Icon size={21} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong className="text-app truncate text-sm">{notification.title}</strong>
                      <span
                        className={`${presentation.labelClass} rounded-full px-2 py-0.5 text-[12px] font-semibold`}
                      >
                        {t(`notifyInbox.kinds.${notification.kind}`)}
                      </span>
                      {notification.priority !== 'NORMAL' && (
                        <span className="soft-danger rounded-full px-2 py-0.5 text-[12px] font-semibold">
                          {t(`notifyInbox.priorities.${notification.priority}`)}
                        </span>
                      )}
                    </span>
                    <span className="text-app-muted mt-1 block truncate">
                      {notification.content}
                    </span>
                  </span>
                  <time
                    className="text-app-muted hidden shrink-0 sm:block"
                    dateTime={notification.sentAt}
                  >
                    {formatDate(notification.sentAt)}
                  </time>
                </button>
              )
            })
          )}
        </div>
        <footer className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageChange={setPage}
            onPageSizeChange={(value) => {
              setPageSize(value)
              setPage(1)
            }}
          />
          {hasMore && (
            <div className="mt-3 flex justify-center">
              <Button variant="secondary" disabled={loading} onClick={() => void loadMore()}>
                {i18n.resolvedLanguage === 'en'
                  ? 'Load older notifications'
                  : 'Tải thông báo cũ hơn'}
              </Button>
            </div>
          )}
        </footer>
      </section>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('notifyInbox.details.title')}
          className="mobile-overlay fixed inset-0 z-[80] grid place-items-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedId(null)
          }}
        >
          <section className="bg-surface border-app-border max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl border shadow-2xl">
            <header className="border-app-border flex items-center justify-between border-b px-5 py-4">
              <h2 className="text-app text-base font-semibold">{t('notifyInbox.details.title')}</h2>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-app-muted interactive-muted grid h-9 w-9 place-items-center rounded-lg"
                aria-label={t('common.close')}
              >
                <X size={19} />
              </button>
            </header>
            <div className="app-scrollbar max-h-[calc(92vh-132px)] overflow-y-auto p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {(() => {
                  const presentation = kindPresentation[selected.kind]
                  const Icon = presentation.icon
                  return (
                    <span
                      className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${presentation.iconClass}`}
                    >
                      <Icon size={29} />
                    </span>
                  )
                })()}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`${kindPresentation[selected.kind].labelClass} rounded-full px-2.5 py-1 text-[12px] font-semibold`}
                    >
                      {t(`notifyInbox.kinds.${selected.kind}`)}
                    </span>
                    <span className="bg-surface-muted text-app-muted rounded-full px-2.5 py-1 text-[12px] font-semibold">
                      {t(`notifyInbox.sources.${selected.sourceType}`)}
                    </span>
                  </div>
                  <h3 className="text-app mt-2 text-xl font-semibold">{selected.title}</h3>
                  <p className="text-app-muted mt-2 flex items-center gap-2">
                    <Clock3 size={15} /> {formatDate(selected.sentAt, true)}
                  </p>
                </div>
                <div
                  className={
                    selected.isRead
                      ? 'soft-success rounded-xl px-4 py-3'
                      : 'soft-primary rounded-xl px-4 py-3'
                  }
                >
                  <p className="flex items-center gap-2 font-semibold">
                    {selected.isRead ? <Check size={16} /> : <Info size={16} />}
                    {t(selected.isRead ? 'notifyInbox.details.read' : 'notifyInbox.details.unread')}
                  </p>
                </div>
              </div>

              <div className="border-app-border mt-5 border-t pt-5">
                <h4 className="text-app font-semibold">{t('notifyInbox.details.content')}</h4>
                <p className="text-app mt-3 whitespace-pre-wrap text-sm leading-7">
                  {selected.content}
                </p>
              </div>

              <div className="border-app-border mt-5 border-t pt-5">
                <h4 className="text-app font-semibold">{t('notifyInbox.details.general')}</h4>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-app-muted">{t('notifyInbox.details.priority')}</dt>
                    <dd className="text-app mt-1 font-medium">
                      {t(`notifyInbox.priorities.${selected.priority}`)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-app-muted">{t('notifyInbox.details.sender')}</dt>
                    <dd className="text-app mt-1 flex items-center gap-2 font-medium">
                      <UserRound size={15} />
                      {selected.createdByName ?? t('notifyInbox.details.automaticSystem')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-app-muted">{t('notifyInbox.details.source')}</dt>
                    <dd className="text-app mt-1 flex items-center gap-2 font-medium">
                      <Megaphone size={15} /> {t(`notifyInbox.sources.${selected.sourceType}`)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-app-muted">{t('notifyInbox.details.sentAt')}</dt>
                    <dd className="text-app mt-1 font-medium">
                      {formatDate(selected.sentAt, true)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
            <footer className="border-app-border flex flex-wrap justify-end gap-2 border-t px-5 py-4">
              {selected.requiresAcknowledgement && !selected.acknowledgedAt && (
                <Button variant="secondary" onClick={() => void acknowledge(selected.id)}>
                  <span className="flex items-center gap-2">
                    <CheckCheck size={16} /> {t('notifications.acknowledge')}
                  </span>
                </Button>
              )}
              {selected.targetPath && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    const path = selected.targetPath!
                    const permitted =
                      path.startsWith('/') &&
                      !path.startsWith('//') &&
                      (user?.role === 'STUDENT'
                        ? path.startsWith('/student/')
                        : !path.startsWith('/student/'))
                    if (permitted) {
                      setSelectedId(null)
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
              <Button onClick={() => setSelectedId(null)}>{t('common.close')}</Button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
