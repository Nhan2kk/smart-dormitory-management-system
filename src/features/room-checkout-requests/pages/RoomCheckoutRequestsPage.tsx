import {
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Filter,
  Image,
  Inbox,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type { RoomCheckoutRequest, RoomCheckoutRequestStatus } from '../../../common/types'
import { MOCK_ROOM_CHECKOUT_REQUESTS } from '../../../mocks/room-checkout-requests.mock'

const PAGE_SIZE = 8
const STATUS_CLASS: Record<RoomCheckoutRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}

export function RoomCheckoutRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [requests, setRequests] = useState(MOCK_ROOM_CHECKOUT_REQUESTS)
  const [selectedId, setSelectedId] = useState(MOCK_ROOM_CHECKOUT_REQUESTS[0]?.id ?? '')
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [building, setBuilding] = useState('all')
  const [room, setRoom] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(true)
  const [page, setPage] = useState(1)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const totals = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((item) => item.status === 'pending').length,
      approved: requests.filter((item) => item.status === 'approved').length,
      rejected: requests.filter((item) => item.status === 'rejected').length,
    }),
    [requests],
  )

  const filtered = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return requests.filter((item) => {
      const submittedDate = item.submittedAt.slice(0, 10)
      return (
        (!search ||
          item.id.toLocaleLowerCase(locale).includes(search) ||
          item.studentCode.toLocaleLowerCase(locale).includes(search) ||
          item.studentName.toLocaleLowerCase(locale).includes(search)) &&
        (status === 'all' || item.status === status) &&
        (building === 'all' || item.building === building) &&
        (room === 'all' || item.room === room) &&
        (!fromDate || submittedDate >= fromDate) &&
        (!toDate || submittedDate <= toDate)
      )
    })
  }, [building, fromDate, keyword, locale, requests, room, status, toDate])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const selected = requests.find((item) => item.id === selectedId) ?? null
  const allPageRowsSelected =
    pageItems.length > 0 && pageItems.every((item) => selectedRows.includes(item.id))

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(`${value}T00:00:00`))

  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setBuilding('all')
    setRoom('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const updateStatus = (nextStatus: RoomCheckoutRequestStatus) => {
    if (!selected) return
    setRequests((current) =>
      current.map((item) => (item.id === selected.id ? { ...item, status: nextStatus } : item)),
    )
    notify(
      t(
        nextStatus === 'approved'
          ? 'roomCheckout.messages.approved'
          : 'roomCheckout.messages.rejected',
      ),
      nextStatus === 'approved' ? 'success' : 'warning',
    )
  }

  const statCards = [
    { key: 'total', icon: Inbox, value: totals.total, tone: 'soft-primary' },
    { key: 'pending', icon: Clock3, value: totals.pending, tone: 'soft-warning' },
    { key: 'approved', icon: CheckCircle2, value: totals.approved, tone: 'soft-success' },
    { key: 'rejected', icon: XCircle, value: totals.rejected, tone: 'soft-danger' },
  ] as const
  const buildingOptions = [
    { value: 'all', label: t('roomCheckout.filters.allBuildings') },
    ...['Tòa A', 'Tòa B', 'Tòa C'].map((value) => ({ value, label: value })),
  ]
  const roomOptions = [
    { value: 'all', label: t('roomCheckout.filters.allRooms') },
    ...Array.from(new Set(requests.map((item) => item.room))).map((value) => ({
      value,
      label: value,
    })),
  ]

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('roomCheckout.title')}</h1>
        <Button onClick={() => notify(t('roomCheckout.messages.received'), 'success')}>
          <span className="flex items-center gap-2">
            <Plus size={16} /> {t('roomCheckout.receive')}
          </span>
        </Button>
      </header>

      <section className="grid shrink-0 grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map(({ key, icon: Icon, value, tone }) => (
          <article
            key={key}
            className="border-app-border bg-surface flex items-center gap-3 rounded-xl border p-3"
          >
            <span className={`${tone} grid h-10 w-10 shrink-0 place-items-center rounded-full`}>
              <Icon size={19} />
            </span>
            <div>
              <p className="text-app-muted">{t(`roomCheckout.stats.${key}`)}</p>
              <p className="text-app text-[22px] font-semibold">{value}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <section className="border-app-border bg-surface flex min-h-[560px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <div className="border-app-border shrink-0 space-y-2 border-b p-3">
            <div className="flex gap-2">
              <label className="focus-group border-app-border bg-surface-muted flex min-w-0 flex-1 items-center rounded-lg border px-3">
                <Search className="text-app-muted shrink-0" size={16} />
                <input
                  value={keyword}
                  onChange={(event) => {
                    setKeyword(event.target.value)
                    setPage(1)
                  }}
                  placeholder={t('roomCheckout.filters.search')}
                  className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowAdvanced((value) => !value)}
                className="border-app-border text-app-muted interactive-muted flex shrink-0 items-center gap-2 rounded-lg border px-3 font-semibold"
              >
                <Filter size={15} />
                <span className="hidden sm:inline">{t('roomCheckout.filters.advanced')}</span>
              </button>
            </div>
            {showAdvanced && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.5fr_auto]">
                <Dropdown
                  value={status}
                  onChange={(value) => {
                    setStatus(value)
                    setPage(1)
                  }}
                  options={[
                    { value: 'all', label: t('roomCheckout.filters.allStatuses') },
                    ...(['pending', 'approved', 'rejected'] as const).map((value) => ({
                      value,
                      label: t(`roomCheckout.status.${value}`),
                    })),
                  ]}
                />
                <Dropdown
                  value={building}
                  onChange={(value) => {
                    setBuilding(value)
                    setPage(1)
                  }}
                  options={buildingOptions}
                />
                <Dropdown
                  value={room}
                  onChange={(value) => {
                    setRoom(value)
                    setPage(1)
                  }}
                  options={roomOptions}
                />
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: fromDate, setter: setFromDate, label: 'fromDate' },
                    { value: toDate, setter: setToDate, label: 'toDate' },
                  ].map((dateInput) => (
                    <label
                      key={dateInput.label}
                      className="border-app-border bg-surface-muted text-app-muted flex items-center gap-1 rounded-xl border px-2"
                    >
                      <CalendarDays size={14} className="shrink-0" />
                      <input
                        type="date"
                        value={dateInput.value}
                        onChange={(event) => {
                          dateInput.setter(event.target.value)
                          setPage(1)
                        }}
                        aria-label={t(`roomCheckout.filters.${dateInput.label}`)}
                        className="text-app min-w-0 flex-1 bg-transparent py-2 outline-none"
                      />
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="border-app-border text-app-muted interactive-muted flex items-center justify-center gap-2 rounded-lg border px-3 font-semibold"
                >
                  <RotateCcw size={15} /> {t('roomCheckout.filters.reset')}
                </button>
              </div>
            )}
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={allPageRowsSelected}
                      onChange={(event) =>
                        setSelectedRows((current) =>
                          event.target.checked
                            ? Array.from(new Set([...current, ...pageItems.map((item) => item.id)]))
                            : current.filter((id) => !pageItems.some((item) => item.id === id)),
                        )
                      }
                      aria-label={t('roomCheckout.table.selectAll')}
                      className="accent-primary h-4 w-4"
                    />
                  </th>
                  {[
                    'index',
                    'requestId',
                    'student',
                    'currentRoom',
                    'expectedDate',
                    'submittedAt',
                    'status',
                    'actions',
                  ].map((key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`roomCheckout.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((request, index) => (
                  <tr
                    key={request.id}
                    onClick={() => setSelectedId(request.id)}
                    className={`border-app-border cursor-pointer border-t transition ${selectedId === request.id ? 'bg-surface-muted' : 'hover:bg-surface-muted'}`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedRows.includes(request.id)}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) =>
                          setSelectedRows((current) =>
                            event.target.checked
                              ? [...current, request.id]
                              : current.filter((id) => id !== request.id),
                          )
                        }
                        aria-label={t('roomCheckout.table.selectRow', { id: request.id })}
                        className="accent-primary h-4 w-4"
                      />
                    </td>
                    <td className="text-app-muted px-3 py-2.5">
                      {(safePage - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="text-app px-3 py-2.5 font-semibold">{request.id}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-semibold">{request.studentName}</p>
                      <p className="text-app-muted mt-0.5">{request.studentCode}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-medium">
                        {request.room} · {request.floor}
                      </p>
                      <p className="text-app-muted mt-0.5">{request.bed}</p>
                    </td>
                    <td className="text-app px-3 py-2.5 font-medium">
                      {formatDate(request.expectedCheckoutDate)}
                    </td>
                    <td className="text-app px-3 py-2.5">{formatDateTime(request.submittedAt)}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`${STATUS_CLASS[request.status]} rounded-md px-2 py-1 font-semibold`}
                      >
                        {t(`roomCheckout.status.${request.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title={t('common.view')}
                          aria-label={t('common.view')}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          title={t('roomCheckout.moreActions')}
                          aria-label={t('roomCheckout.moreActions')}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <MoreVertical size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageItems.length && (
                  <tr>
                    <td colSpan={9} className="text-app-muted py-12 text-center">
                      {t('roomCheckout.table.noResults')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="border-app-border shrink-0 border-t p-3">
            <Pagination
              currentPage={safePage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </section>

        <CheckoutDetails
          request={selected}
          locale={locale}
          onClose={() => setSelectedId('')}
          onApprove={() => updateStatus('approved')}
          onReject={() => updateStatus('rejected')}
          onDownload={() => notify(t('roomCheckout.messages.downloaded'), 'success')}
        />
      </div>
    </div>
  )
}

function CheckoutDetails({
  request,
  locale,
  onClose,
  onApprove,
  onReject,
  onDownload,
}: {
  request: RoomCheckoutRequest | null
  locale: string
  onClose: () => void
  onApprove: () => void
  onReject: () => void
  onDownload: () => void
}) {
  const { t } = useTranslation()
  if (!request) {
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('roomCheckout.details.empty')}
      </aside>
    )
  }
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const date = new Intl.DateTimeFormat(locale).format(
    new Date(`${request.expectedCheckoutDate}T00:00:00`),
  )

  return (
    <aside className="border-app-border bg-surface flex min-h-[420px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('roomCheckout.details.title')}</h2>
        <span className={`${STATUS_CLASS[request.status]} rounded-md px-2 py-1 font-semibold`}>
          {t(`roomCheckout.status.${request.status}`)}
        </span>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{request.id}</strong>
          <span className="text-app-muted flex items-center gap-1.5">
            <Clock3 size={14} /> {dateTime(request.submittedAt)}
          </span>
        </div>

        <DetailSection title={t('roomCheckout.details.studentInfo')}>
          <div className="flex items-center gap-3">
            <span className="soft-accent grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold">
              {request.studentName
                .split(' ')
                .slice(-2)
                .map((part) => part[0])
                .join('')}
            </span>
            <div>
              <p className="text-app font-semibold">{request.studentName}</p>
              <p className="text-app-muted">{request.studentCode}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
            <Info label={t('roomCheckout.details.faculty')} value={request.faculty} />
            <Info label={t('roomCheckout.details.className')} value={request.className} />
            <Info label={t('roomCheckout.details.phone')} value={request.phone} />
            <Info label={t('roomCheckout.details.email')} value={request.email} />
          </dl>
        </DetailSection>

        <DetailSection title={t('roomCheckout.details.currentRoom')}>
          <div className="border-app-border bg-surface-muted flex items-center gap-3 rounded-lg border p-3">
            <span className="soft-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
              <Building2 size={18} />
            </span>
            <div>
              <strong className="text-app">
                {request.room} · {request.floor}
              </strong>
              <p className="text-app-muted mt-1">
                {request.bed} · {request.building}
              </p>
            </div>
          </div>
        </DetailSection>

        <DetailSection title={t('roomCheckout.details.requestInfo')}>
          <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
            <InfoRow
              label={t('roomCheckout.details.expectedDate')}
              value={date}
              icon={<CalendarDays size={15} />}
            />
            <InfoRow
              label={t('roomCheckout.details.reason')}
              value={request.reason}
              icon={<FileText size={15} />}
            />
            <InfoRow label={t('roomCheckout.details.studentNote')} value={request.studentNote} />
          </div>
        </DetailSection>

        <DetailSection
          title={`${t('roomCheckout.details.attachments')} (${request.attachments.length})`}
        >
          {request.attachments.length ? (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {request.attachments.map((attachment) => (
                <button
                  key={attachment.id}
                  type="button"
                  onClick={onDownload}
                  className="border-app-border interactive-muted flex min-w-0 items-center gap-2 rounded-lg border p-2 text-left"
                >
                  <span
                    className={`${attachment.kind === 'document' ? 'soft-danger' : 'soft-primary'} grid h-8 w-8 shrink-0 place-items-center rounded-lg`}
                  >
                    {attachment.kind === 'document' ? <FileText size={16} /> : <Image size={16} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-app block truncate font-medium">{attachment.name}</span>
                    <span className="text-app-muted block">{attachment.size}</span>
                  </span>
                  <Download className="text-primary shrink-0" size={15} />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-app-muted">{t('roomCheckout.details.noAttachments')}</p>
          )}
        </DetailSection>

        <DetailSection title={t('roomCheckout.details.history')}>
          <div className="space-y-3">
            {request.history.map((item) => (
              <div key={item.id} className="flex gap-3">
                <span
                  className={`${item.state === 'completed' ? 'bg-primary text-on-primary' : 'border-primary text-primary border'} mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full`}
                >
                  {item.state === 'completed' && <Check size={10} />}
                </span>
                <div>
                  <p className="text-app font-medium">{t(item.labelKey)}</p>
                  {item.occurredAt && <p className="text-app-muted">{dateTime(item.occurredAt)}</p>}
                </div>
              </div>
            ))}
          </div>
        </DetailSection>
      </div>
      <div className="border-app-border grid shrink-0 grid-cols-3 gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button variant="danger" onClick={onReject} disabled={request.status !== 'pending'}>
          {t('roomCheckout.actions.reject')}
        </Button>
        <Button onClick={onApprove} disabled={request.status !== 'pending'}>
          {t('roomCheckout.actions.approve')}
        </Button>
      </div>
    </aside>
  )
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-app mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-app-muted">{label}</dt>
      <dd className="text-app truncate font-medium">{value}</dd>
    </div>
  )
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 p-3">
      <span className="text-app-muted">{label}</span>
      <span className="text-app flex gap-2 font-medium">
        {icon && <span className="text-primary shrink-0">{icon}</span>}
        {value}
      </span>
    </div>
  )
}
