import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { CheckCheck, Repeat, RotateCcw, Search, Users, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants'
import { hasPermission } from '../../../common/utils/permission'
import { useAppStore } from '../../../app/store'
import type { DataTableSort } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import {
  Dropdown,
  PageSkeleton,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
  RefreshButton,
} from '../../../common/components'
import type { Announcement, AnnouncementRecipient, AnnouncementStatus } from '../../../common/types'
import { announcementApi } from '../api/notification.api'
import { AnnouncementRecipientsDialog } from '../components/AnnouncementRecipientsDialog'
import { NotificationManagementTable } from '../components/NotificationManagementTable'
import { formatDateTime } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

type DeliveryStats = {
  recipientCount: number
  readCount: number
  unreadCount: number
  acknowledgedCount: number
}

const TARGET_PREVIEW_SIZE = 5

export function NotificationManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const canSend = hasPermission(user, PERMISSIONS.NOTIFICATION_SEND)
  const openCompose = (purpose: 'resend' | 'edit', id: string) =>
    void navigate(`${ROUTE_PATHS.notificationCreate}?${purpose}=${encodeURIComponent(id)}`)
  const [items, setItems] = useState<Announcement[]>([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | AnnouncementStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Announcement | null>(null)
  const [deliveryStats, setDeliveryStats] = useState<DeliveryStats | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  // Với "Người dùng cụ thể": vài người nhận đầu (mã · họ tên) hiển thị ngay trong popup chi tiết.
  const [targetPreview, setTargetPreview] = useState<{
    items: AnnouncementRecipient[]
    total: number
  } | null>(null)
  const [recipientsOf, setRecipientsOf] = useState<Announcement | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  useReportExportSource('notifications.management', async (page) => {
    const result = await announcementApi.getAll(
      page,
      100,
      status === 'all' ? undefined : status,
      sortQuery(sort),
    )
    const keyword = search.trim().toLocaleLowerCase(locale)
    return {
      ...result,
      content: keyword
        ? result.content.filter((item) =>
            [item.title, item.content, item.createdByName].some((value) =>
              value.toLocaleLowerCase(locale).includes(keyword),
            ),
          )
        : result.content,
    }
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await announcementApi.getAll(
        page - 1,
        pageSize,
        status === 'all' ? undefined : status,
        sortQuery(sort),
      )
      setItems(response.content)
      setTotalItems(response.totalElements)
    } catch (error) {
      notify(error instanceof Error ? error.message : t('adminNotifications.loadError'), 'error')
    } finally {
      setLoading(false)
    }
  }, [notify, page, pageSize, sort, status, t])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const visibleItems = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase(locale)
    if (!keyword) return items
    return items.filter(
      (item) =>
        item.title.toLocaleLowerCase(locale).includes(keyword) ||
        item.content.toLocaleLowerCase(locale).includes(keyword) ||
        item.createdByName.toLocaleLowerCase(locale).includes(keyword),
    )
  }, [items, locale, search])

  const perform = async (id: string, action: 'publish' | 'cancel' | 'stopRecurrence') => {
    setWorkingId(id)
    try {
      if (action === 'publish') await announcementApi.publish(id)
      else if (action === 'cancel') await announcementApi.cancel(id)
      else {
        const updated = await announcementApi.stopRecurrence(id)
        setSelected((current) => (current?.id === id ? updated : current))
      }
      notify(t(`adminNotifications.${action}Success`), 'success')
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t('common.unknownError'), 'error')
    } finally {
      setWorkingId(null)
    }
  }

  const openDetails = async (item: Announcement) => {
    setSelected(item)
    setDeliveryStats(null)
    setTargetPreview(null)
    setDetailLoading(true)
    try {
      const [stats, recipients] = await Promise.all([
        announcementApi.getDeliveryStats(item.id),
        item.audience.type === 'USERS'
          ? announcementApi.getRecipients(item.id, 0, TARGET_PREVIEW_SIZE)
          : Promise.resolve(null),
      ])
      setDeliveryStats(stats)
      if (recipients) {
        setTargetPreview({ items: recipients.content, total: recipients.totalElements })
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : t('common.unknownError'), 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const formatDate = (value: string | null) => (value ? formatDateTime(new Date(value)) : '—')

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
        <SkeletonPageHeader
          title={t('adminNotifications.title')}
          actions={['w-28']}
          className="h-14"
        />
        <SkeletonTablePanel toolbar columns={7} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('adminNotifications.title')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton tableId="notifications.management" disabled={loading} />
          <RefreshButton onClick={() => void load()} loading={loading} />
        </div>
      </header>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="border-app-border flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          <label className="focus-group border-app-border bg-surface flex w-full items-center h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 sm:w-[300px]">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('adminNotifications.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <Dropdown
            className="w-full sm:w-56"
            value={status}
            onChange={(value) => {
              setStatus(value as typeof status)
              setPage(1)
            }}
            options={[
              { value: 'all', label: t('adminNotifications.filters.allStatuses') },
              ...(
                [
                  'DRAFT',
                  'SCHEDULED',
                  'PUBLISHING',
                  'FAILED',
                  'PUBLISHED',
                  'EXPIRED',
                  'CANCELLED',
                ] as const
              ).map((value) => ({
                value,
                label: t(`adminNotifications.announcementStatus.${value}`),
              })),
            ]}
          />
        </div>

        <NotificationManagementTable
          items={visibleItems}
          isLoading={loading}
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          workingId={workingId}
          formatDate={formatDate}
          onView={(item) => void openDetails(item)}
          onRecipients={setRecipientsOf}
          onPublish={(id) => void perform(id, 'publish')}
          onCancel={(id) => void perform(id, 'cancel')}
          onResend={(item) => openCompose('resend', item.id)}
          onEdit={(item) => openCompose('edit', item.id)}
          onPageChange={setPage}
          onPageSizeChange={(value) => {
            setPageSize(value)
            setPage(1)
          }}
          sort={sort}
          onSortChange={(next) => {
            setSort(next)
            setPage(1)
          }}
        />
      </section>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          className="mobile-overlay fixed inset-0 z-[70] grid place-items-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null)
          }}
        >
          <section className="bg-surface border-app-border max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl">
            <header className="border-app-border flex items-start justify-between gap-4 border-b p-4">
              <div>
                <p className="text-app-muted font-mono text-[12px]">{selected.code}</p>
                <h2 className="text-app mt-1 text-lg font-semibold">{selected.title}</h2>
              </div>
              {canSend && selected.status !== 'DRAFT' && selected.status !== 'SCHEDULED' && (
                <button
                  type="button"
                  onClick={() => openCompose('resend', selected.id)}
                  className="text-primary interactive-muted ml-auto flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-semibold"
                >
                  <RotateCcw size={15} /> {t('adminNotifications.managementActions.resend')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-app-muted interactive-muted grid h-9 w-9 shrink-0 place-items-center rounded-lg"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </header>
            <div className="app-scrollbar max-h-[calc(90vh-76px)] overflow-y-auto p-4">
              <div className="grid gap-2 sm:grid-cols-4">
                {[
                  ['recipients', deliveryStats?.recipientCount ?? selected.recipientCount],
                  ['read', deliveryStats?.readCount ?? 0],
                  ['unread', deliveryStats?.unreadCount ?? 0],
                  ['acknowledged', deliveryStats?.acknowledgedCount ?? 0],
                ].map(([key, value]) => (
                  <div key={key} className="bg-surface-muted rounded-xl p-3">
                    <p className="text-app-muted text-[12px]">
                      {t(`adminNotifications.details.${key}`)}
                    </p>
                    <p className="text-app mt-1 text-xl font-semibold">
                      {detailLoading ? <Skeleton className="h-7 w-12" /> : value}
                    </p>
                  </div>
                ))}
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-app-muted">{t('adminNotifications.table.status')}</dt>
                  <dd className="text-app mt-1 font-medium">
                    {t(`adminNotifications.announcementStatus.${selected.status}`)}
                  </dd>
                </div>
                <div>
                  <dt className="text-app-muted">{t('adminNotifications.table.audience')}</dt>
                  <dd className="text-app mt-1 flex flex-wrap items-center gap-2 font-medium">
                    {t(`adminNotifications.audienceType.${selected.audience.type}`)}
                    {selected.audience.type === 'USERS' && (
                      <button
                        type="button"
                        onClick={() => setRecipientsOf(selected)}
                        className="text-primary interactive-muted flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium"
                      >
                        <Users size={14} /> {t('adminNotifications.actions.recipients')}
                      </button>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-app-muted">{t('adminNotifications.table.sender')}</dt>
                  <dd className="text-app mt-1 font-medium">{selected.createdByName}</dd>
                </div>
                <div>
                  <dt className="text-app-muted">{t('adminNotifications.table.sendAt')}</dt>
                  <dd className="text-app mt-1 font-medium">
                    {formatDate(selected.publishedAt ?? selected.scheduledAt)}
                  </dd>
                </div>
                {(selected.recurrence !== 'NONE' || selected.recurrenceParentId) && (
                  <div className="sm:col-span-2">
                    <dt className="text-app-muted">{t('adminNotifications.compose.repeat')}</dt>
                    <dd className="text-app mt-1 flex flex-wrap items-center gap-2 font-medium">
                      <Repeat size={15} className="text-primary" />
                      {selected.recurrenceParentId
                        ? t('adminNotifications.recurrenceOccurrence')
                        : selected.nextRunAt
                          ? t('adminNotifications.recurrenceNext', {
                              period: t(`adminNotifications.recurrence.${selected.recurrence}`),
                              time: formatDate(selected.nextRunAt),
                              count: selected.recurrenceRunCount,
                            })
                          : t('adminNotifications.recurrenceWaiting', {
                              period: t(`adminNotifications.recurrence.${selected.recurrence}`),
                            })}
                      {selected.recurrence !== 'NONE' && !selected.recurrenceParentId && (
                        <button
                          type="button"
                          disabled={workingId === selected.id}
                          onClick={() => void perform(selected.id, 'stopRecurrence')}
                          className="text-danger interactive-muted rounded-md px-1.5 py-0.5 text-[13px] font-semibold disabled:opacity-50"
                        >
                          {t('adminNotifications.actions.stopRecurrence')}
                        </button>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
              {selected.audience.type === 'USERS' && (
                <div className="mt-4">
                  <p className="text-app-muted">{t('adminNotifications.details.specificUsers')}</p>
                  {targetPreview ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {targetPreview.items.map((recipient) => (
                        <span
                          key={recipient.userId}
                          className="border-app-border bg-surface-muted rounded-lg border px-2 py-1"
                        >
                          <span className="text-sidebar-tone font-medium">{recipient.code}</span>
                          <span className="text-app"> · {recipient.fullName ?? '—'}</span>
                        </span>
                      ))}
                      {targetPreview.total > targetPreview.items.length && (
                        <button
                          type="button"
                          onClick={() => setRecipientsOf(selected)}
                          className="text-primary interactive-muted rounded-lg px-2 py-1 font-medium"
                        >
                          {t('adminNotifications.details.moreUsers', {
                            count: targetPreview.total - targetPreview.items.length,
                          })}
                        </button>
                      )}
                    </div>
                  ) : detailLoading ? (
                    <Skeleton className="mt-1.5 h-4 w-2/3" />
                  ) : (
                    <p className="text-app mt-1">—</p>
                  )}
                </div>
              )}
              <div className="border-app-border mt-4 border-t pt-4">
                <p className="text-app whitespace-pre-wrap leading-6">{selected.content}</p>
                {selected.requiresAcknowledgement && (
                  <p className="text-success mt-3 flex items-center gap-2 font-semibold">
                    <CheckCheck size={16} />{' '}
                    {t('adminNotifications.details.requiresAcknowledgement')}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {recipientsOf && (
        <AnnouncementRecipientsDialog
          announcement={recipientsOf}
          formatDate={formatDate}
          onClose={() => setRecipientsOf(null)}
        />
      )}
    </div>
  )
}
