import {
  BellRing,
  Clock3,
  Copy,
  Eye,
  FilePenLine,
  Info,
  LayoutTemplate,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type { AdminNotificationStatus } from '../../../common/types'
import {
  MOCK_ADMIN_NOTIFICATIONS,
  MOCK_NOTIFICATION_TEMPLATES,
} from '../../../mocks/admin-notifications.mock'

const PAGE_SIZE = 6
const MOCK_TOTALS = {
  total: MOCK_ADMIN_NOTIFICATIONS.length,
  sent: MOCK_ADMIN_NOTIFICATIONS.filter((item) => item.status === 'sent').length,
  scheduled: MOCK_ADMIN_NOTIFICATIONS.filter((item) => item.status === 'scheduled').length,
  draft: MOCK_ADMIN_NOTIFICATIONS.filter((item) => item.status === 'draft').length,
}

const STATUS_CLASS: Record<AdminNotificationStatus, string> = {
  sent: 'soft-success',
  scheduled: 'soft-warning',
  draft: 'bg-surface-muted text-app-muted',
}

const TEMPLATE_CLASS = {
  primary: 'soft-primary',
  success: 'soft-success',
  warning: 'soft-warning',
  accent: 'soft-accent',
} as const

export function NotificationManagementPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [audience, setAudience] = useState('all')
  const [page, setPage] = useState(1)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const filtered = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase(locale)
    return MOCK_ADMIN_NOTIFICATIONS.filter((notification) => {
      const matchesSearch =
        !normalizedSearch ||
        t(notification.titleKey).toLocaleLowerCase(locale).includes(normalizedSearch) ||
        t(notification.summaryKey).toLocaleLowerCase(locale).includes(normalizedSearch) ||
        notification.sender.toLocaleLowerCase(locale).includes(normalizedSearch)
      return (
        matchesSearch &&
        (status === 'all' || notification.status === status) &&
        (audience === 'all' || notification.audience === audience)
      )
    })
  }, [audience, locale, search, status, t])

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setAudience('all')
    setPage(1)
  }
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      : '—'

  const statCards = [
    { key: 'total', icon: BellRing, value: MOCK_TOTALS.total, tone: 'soft-primary' },
    { key: 'sent', icon: Send, value: MOCK_TOTALS.sent, tone: 'soft-success' },
    { key: 'scheduled', icon: Clock3, value: MOCK_TOTALS.scheduled, tone: 'soft-warning' },
    { key: 'draft', icon: FilePenLine, value: MOCK_TOTALS.draft, tone: 'soft-accent' },
  ] as const

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <h1 className="text-app text-[22px] font-semibold">{t('adminNotifications.title')}</h1>
        <Button onClick={() => void navigate(ROUTE_PATHS.notificationCreate)}>
          <span className="flex items-center gap-2">
            <Send size={16} /> {t('adminNotifications.create')}
          </span>
        </Button>
      </header>

      <section className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ key, icon: Icon, value, tone }) => (
          <article
            key={key}
            className="border-app-border bg-surface flex items-center gap-3 rounded-xl border p-3"
          >
            <span className={`${tone} grid h-10 w-10 shrink-0 place-items-center rounded-full`}>
              <Icon size={19} />
            </span>
            <div>
              <p className="text-app-muted">{t(`adminNotifications.stats.${key}`)}</p>
              <p className="text-app text-[22px] font-semibold">{value}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="border-app-border bg-surface flex min-h-0 flex-col overflow-hidden rounded-xl border">
          <div className="border-app-border grid shrink-0 gap-2 border-b p-3 md:grid-cols-[minmax(220px,1fr)_180px_190px_auto]">
            <label className="focus-group border-app-border bg-surface-muted flex items-center rounded-lg border px-3">
              <Search className="text-app-muted shrink-0" size={16} />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder={t('adminNotifications.filters.search')}
                className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
              />
            </label>
            <Dropdown
              value={status}
              onChange={(value) => {
                setStatus(value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: t('adminNotifications.filters.allStatuses') },
                ...(['sent', 'scheduled', 'draft'] as const).map((value) => ({
                  value,
                  label: t(`adminNotifications.status.${value}`),
                })),
              ]}
            />
            <Dropdown
              value={audience}
              onChange={(value) => {
                setAudience(value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: t('adminNotifications.filters.allAudiences') },
                ...(['allStudents', 'buildingA', 'studentGroup', 'allStaff'] as const).map(
                  (value) => ({ value, label: t(`adminNotifications.audience.${value}`) }),
                ),
              ]}
            />
            <button
              type="button"
              onClick={resetFilters}
              className="border-app-border text-app-muted interactive-muted flex items-center justify-center gap-2 rounded-lg border px-3 font-semibold"
            >
              <RotateCcw size={15} /> {t('adminNotifications.filters.reset')}
            </button>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead className="bg-surface-muted text-app-muted sticky top-0 z-10">
                <tr>
                  {['index', 'title', 'audience', 'sendAt', 'sender', 'status', 'actions'].map(
                    (key) => (
                      <th key={key} className="px-3 py-2.5 font-semibold">
                        {t(`adminNotifications.table.${key}`)}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((notification, index) => (
                  <tr key={notification.id} className="border-app-border border-t">
                    <td className="text-app-muted px-3 py-2.5">
                      {(page - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-semibold">{t(notification.titleKey)}</p>
                      <p className="text-app-muted mt-0.5">{t(notification.summaryKey)}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-medium">
                        {t(`adminNotifications.audience.${notification.audience}`)}
                      </p>
                      <p className="text-app-muted">{notification.recipientCount}</p>
                    </td>
                    <td className="text-app px-3 py-2.5">{formatDate(notification.sendAt)}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-medium">{notification.sender}</p>
                      <p className="text-app-muted">
                        {t(`adminNotifications.roles.${notification.senderRole}`)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`${STATUS_CLASS[notification.status]} inline-flex rounded-full px-2 py-1 font-semibold`}
                      >
                        {t(`adminNotifications.status.${notification.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        {notification.status === 'sent' ? (
                          <>
                            <ActionButton label={t('adminNotifications.actions.view')} icon={Eye} />
                            <ActionButton
                              label={t('adminNotifications.actions.duplicate')}
                              icon={Copy}
                            />
                          </>
                        ) : (
                          <>
                            <ActionButton
                              label={t('adminNotifications.actions.edit')}
                              icon={Pencil}
                            />
                            <ActionButton
                              label={t('adminNotifications.actions.delete')}
                              icon={Trash2}
                              danger
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {pageItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-app-muted py-12 text-center">
                      {t('adminNotifications.table.noResults')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="border-app-border shrink-0 border-t p-3">
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </section>

        <aside className="app-scrollbar min-h-0 space-y-3 overflow-y-auto">
          <section className="border-app-border bg-surface rounded-xl border p-3">
            <h2 className="text-app text-sm font-semibold">{t('adminNotifications.quickStats')}</h2>
            <div className="mt-3 space-y-3">
              {(['sent', 'scheduled', 'draft'] as const).map((key) => {
                const value = MOCK_TOTALS[key]
                const percent = Math.round((value / MOCK_TOTALS.total) * 100)
                return (
                  <div key={key}>
                    <div className="mb-1 flex justify-between gap-3">
                      <span className="text-app-muted">
                        {t(`adminNotifications.status.${key}`)}
                      </span>
                      <strong className="text-app">{value}</strong>
                    </div>
                    <div className="bg-surface-muted h-2 overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full ${key === 'sent' ? 'bg-success' : key === 'scheduled' ? 'bg-warning' : 'bg-secondary'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-3">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <LayoutTemplate size={16} /> {t('adminNotifications.templatesTitle')}
            </h2>
            <div className="mt-2 space-y-1.5">
              {MOCK_NOTIFICATION_TEMPLATES.map((template) => (
                <div
                  key={template.id}
                  className="border-app-border flex items-center gap-2 rounded-lg border p-2"
                >
                  <span
                    className={`${TEMPLATE_CLASS[template.tone]} grid h-7 w-7 shrink-0 place-items-center rounded-lg`}
                  >
                    <BellRing size={14} />
                  </span>
                  <span className="text-app min-w-0 flex-1 truncate font-medium">
                    {t(template.titleKey)}
                  </span>
                  <strong className="text-app">{template.usageCount}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="soft-primary rounded-xl p-3">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <Info size={16} /> {t('adminNotifications.notesTitle')}
            </h2>
            <ul className="text-app-muted mt-2 list-disc space-y-1.5 pl-4">
              <li>{t('adminNotifications.notes.sent')}</li>
              <li>{t('adminNotifications.notes.draft')}</li>
              <li>{t('adminNotifications.notes.scheduled')}</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}

function ActionButton({
  label,
  icon: Icon,
  danger = false,
}: {
  label: string
  icon: typeof Eye
  danger?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`${danger ? 'soft-danger' : 'text-app-muted interactive-muted'} grid h-8 w-8 place-items-center rounded-lg`}
    >
      <Icon size={15} />
    </button>
  )
}
