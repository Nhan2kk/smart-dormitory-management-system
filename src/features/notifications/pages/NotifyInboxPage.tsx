import { BellRing, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNotificationStore } from '../../../app/store/notification.store'
import { useAuthStore } from '../../../app/store/auth.store'
import {
  Button,
  PageSkeleton,
  Pagination,
  Skeleton,
  SkeletonList,
  RefreshButton,
} from '../../../common/components'
import type { SystemNotification } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import { NotificationDetailDialog } from '../components/NotificationDetailDialog'
import { StudentNotificationInbox } from '../components/StudentNotificationInbox'
import {
  kindPresentation,
  matchesFilter,
  type InboxFilter,
} from '../utils/notification-presentation'

type SortOrder = 'newest' | 'oldest'

const FILTERS: InboxFilter[] = ['all', 'unread', 'important', 'system', 'announcement', 'manual']

export function NotifyInboxPage() {
  const { user } = useAuthStore()
  const { t, i18n } = useTranslation()
  const {
    notifications,
    loading,
    socketConnected,
    markAsRead,
    acknowledge,
    hasMore,
    loadMore,
    reload,
  } = useNotificationStore()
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

  const formatDate = (value: string) => formatDateTime(value, { seconds: false })

  // Sinh viên dùng hộp thư dạng website; quản lý và nhân viên giữ màn hình cũ.
  if (user?.role === 'STUDENT') return <StudentNotificationInbox />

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
      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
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
        <RefreshButton onClick={() => void reload()} loading={loading} />
      </header>

      <div className="flex shrink-0 flex-wrap gap-3 lg:flex-nowrap">
        <label className="focus-group border-app-border bg-surface flex min-w-0 flex-1 basis-full items-center h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 shadow-sm lg:max-w-md lg:basis-auto">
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
        <NotificationDetailDialog
          notification={selected}
          onAcknowledge={(id) => void acknowledge(id)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  )
}
