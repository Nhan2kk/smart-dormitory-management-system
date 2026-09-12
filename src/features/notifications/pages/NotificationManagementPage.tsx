import { CheckCheck, Eye, Radio, RotateCcw, Search, Send, X, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type { Announcement, AnnouncementStatus } from '../../../common/types'
import { announcementApi } from '../api/notification.api'

const STATUS_CLASS: Record<AnnouncementStatus, string> = {
  DRAFT: 'bg-surface-muted text-app-muted',
  SCHEDULED: 'soft-warning',
  PUBLISHING: 'soft-primary',
  PUBLISHED: 'soft-success',
  EXPIRED: 'bg-surface-muted text-app-muted',
  CANCELLED: 'soft-danger',
}

type DeliveryStats = {
  recipientCount: number
  readCount: number
  unreadCount: number
  acknowledgedCount: number
}

export function NotificationManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const navigate = useNavigate()
  const [items, setItems] = useState<Announcement[]>([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | AnnouncementStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Announcement | null>(null)
  const [deliveryStats, setDeliveryStats] = useState<DeliveryStats | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await announcementApi.getAll(
        page - 1,
        pageSize,
        status === 'all' ? undefined : status,
      )
      setItems(response.content)
      setTotalItems(response.totalElements)
    } catch (error) {
      notify(error instanceof Error ? error.message : t('adminNotifications.loadError'), 'error')
    } finally {
      setLoading(false)
    }
  }, [notify, page, pageSize, status, t])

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

  const perform = async (id: string, action: 'publish' | 'cancel') => {
    setWorkingId(id)
    try {
      if (action === 'publish') await announcementApi.publish(id)
      else await announcementApi.cancel(id)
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
    setDetailLoading(true)
    try {
      setDeliveryStats(await announcementApi.getDeliveryStats(item.id))
    } catch (error) {
      notify(error instanceof Error ? error.message : t('common.unknownError'), 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(new Date(value))
      : '—'

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('adminNotifications.title')}</h1>
          <p className="text-app-muted mt-1">{t('adminNotifications.description')}</p>
        </div>
        <PermissionGate permission={PERMISSIONS.NOTIFICATION_SEND}>
          <Button onClick={() => void navigate(ROUTE_PATHS.notificationCreate)}>
            <span className="flex items-center gap-2">
              <Send size={16} /> {t('adminNotifications.create')}
            </span>
          </Button>
        </PermissionGate>
      </header>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="border-app-border grid shrink-0 gap-2 border-b p-3 md:grid-cols-[minmax(240px,1fr)_220px_auto]">
          <label className="focus-group border-app-border bg-surface flex items-center rounded-lg border px-3">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('adminNotifications.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <Dropdown
            value={status}
            onChange={(value) => {
              setStatus(value as typeof status)
              setPage(1)
            }}
            options={[
              { value: 'all', label: t('adminNotifications.filters.allStatuses') },
              ...(
                ['DRAFT', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'EXPIRED', 'CANCELLED'] as const
              ).map((value) => ({
                value,
                label: t(`adminNotifications.announcementStatus.${value}`),
              })),
            ]}
          />
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setStatus('all')
              setPage(1)
            }}
            className="border-app-border text-app-muted interactive-muted flex items-center justify-center gap-2 rounded-lg border px-3 font-semibold"
          >
            <RotateCcw size={15} /> {t('adminNotifications.filters.reset')}
          </button>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead className="bg-surface-muted text-app-muted sticky top-0 z-10">
              <tr>
                {['code', 'title', 'audience', 'sendAt', 'sender', 'status', 'actions'].map(
                  (key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`adminNotifications.table.${key}`)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr key={item.id} className="border-app-border border-t">
                  <td className="text-app-muted px-3 py-3 font-mono">{item.code}</td>
                  <td className="max-w-sm px-3 py-3">
                    <p className="text-app truncate font-semibold">{item.title}</p>
                    <p className="text-app-muted mt-0.5 line-clamp-1">{item.content}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-app font-medium">
                      {t(`adminNotifications.audienceType.${item.audience.type}`)}
                    </p>
                    <p className="text-app-muted">
                      {t('adminNotifications.recipientCount', { count: item.recipientCount })}
                    </p>
                  </td>
                  <td className="text-app px-3 py-3">
                    {formatDate(item.publishedAt ?? item.scheduledAt)}
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-app font-medium">{item.createdByName}</p>
                    <p className="text-app-muted">{item.createdByRole}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`${STATUS_CLASS[item.status]} status-badge`}>
                      {t(`adminNotifications.announcementStatus.${item.status}`)}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void openDetails(item)}
                        title={t('adminNotifications.actions.view')}
                        className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                      >
                        <Eye size={15} />
                      </button>
                      {(item.status === 'DRAFT' || item.status === 'SCHEDULED') && (
                        <>
                          <PermissionGate permission={PERMISSIONS.NOTIFICATION_SEND}>
                            <button
                              type="button"
                              disabled={workingId === item.id}
                              onClick={() => void perform(item.id, 'publish')}
                              title={t('adminNotifications.managementActions.publish')}
                              className="soft-success grid h-8 w-8 place-items-center rounded-lg disabled:opacity-50"
                            >
                              <Radio size={15} />
                            </button>
                          </PermissionGate>
                          <button
                            type="button"
                            disabled={workingId === item.id}
                            onClick={() => void perform(item.id, 'cancel')}
                            title={t('adminNotifications.managementActions.cancel')}
                            className="soft-danger grid h-8 w-8 place-items-center rounded-lg disabled:opacity-50"
                          >
                            <XCircle size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && visibleItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-app-muted py-12 text-center">
                    {t('adminNotifications.table.noResults')}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} className="p-0">
                    <LoadingOverlay title={t('adminNotifications.loading')} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={page}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageSizeChange={(value) => {
              setPageSize(value)
              setPage(1)
            }}
            onPageChange={setPage}
          />
        </div>
      </section>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          className="fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4"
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
                      {detailLoading ? '…' : value}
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
                  <dd className="text-app mt-1 font-medium">
                    {t(`adminNotifications.audienceType.${selected.audience.type}`)}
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
              </dl>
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
    </div>
  )
}
