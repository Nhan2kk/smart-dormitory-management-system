import {
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Image,
  Inbox,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type { RoomTransferRequest, RoomTransferRequestStatus } from '../../../common/types'
import { MOCK_ROOM_TRANSFER_REQUESTS } from '../../../mocks/room-transfer-requests.mock'

const PAGE_SIZE = 8

const STATUS_CLASS: Record<RoomTransferRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}

export function RoomTransferRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [requests, setRequests] = useState(MOCK_ROOM_TRANSFER_REQUESTS)
  const [selectedId, setSelectedId] = useState(MOCK_ROOM_TRANSFER_REQUESTS[0]?.id ?? '')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [currentBuilding, setCurrentBuilding] = useState('all')
  const [desiredBuilding, setDesiredBuilding] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [note, setNote] = useState('')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const totals = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((request) => request.status === 'pending').length,
      approved: requests.filter((request) => request.status === 'approved').length,
      rejected: requests.filter((request) => request.status === 'rejected').length,
    }),
    [requests],
  )

  const filtered = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
    return requests.filter((request) => {
      const submittedDate = request.submittedAt.slice(0, 10)
      const matchesKeyword =
        !normalizedKeyword ||
        request.id.toLocaleLowerCase(locale).includes(normalizedKeyword) ||
        request.studentName.toLocaleLowerCase(locale).includes(normalizedKeyword) ||
        request.studentCode.toLocaleLowerCase(locale).includes(normalizedKeyword)
      return (
        matchesKeyword &&
        (status === 'all' || request.status === status) &&
        (currentBuilding === 'all' || request.currentLocation.building === currentBuilding) &&
        (desiredBuilding === 'all' || request.desiredLocation.building === desiredBuilding) &&
        (!fromDate || submittedDate >= fromDate) &&
        (!toDate || submittedDate <= toDate)
      )
    })
  }, [currentBuilding, desiredBuilding, fromDate, keyword, locale, requests, status, toDate])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const selected = requests.find((request) => request.id === selectedId) ?? null

  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setCurrentBuilding('all')
    setDesiredBuilding('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const updateStatus = (nextStatus: RoomTransferRequestStatus) => {
    if (!selected) return
    setRequests((current) =>
      current.map((request) =>
        request.id === selected.id ? { ...request, status: nextStatus } : request,
      ),
    )
    notify(
      t(
        nextStatus === 'approved'
          ? 'roomTransfer.messages.approved'
          : 'roomTransfer.messages.rejected',
      ),
      nextStatus === 'approved' ? 'success' : 'warning',
    )
  }

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  const buildingOptions = [
    { value: 'all', label: t('roomTransfer.filters.all') },
    ...['Tòa A', 'Tòa B', 'Tòa C'].map((building) => ({ value: building, label: building })),
  ]
  const statCards = [
    { key: 'total', icon: Inbox, value: totals.total, tone: 'soft-primary' },
    { key: 'pending', icon: Clock3, value: totals.pending, tone: 'soft-warning' },
    { key: 'approved', icon: CheckCircle2, value: totals.approved, tone: 'soft-success' },
    { key: 'rejected', icon: XCircle, value: totals.rejected, tone: 'soft-danger' },
  ] as const

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('roomTransfer.title')}</h1>
        <Button onClick={() => notify(t('roomTransfer.messages.received'), 'success')}>
          <span className="flex items-center gap-2">
            <Plus size={16} /> {t('roomTransfer.receive')}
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
              <p className="text-app-muted">{t(`roomTransfer.stats.${key}`)}</p>
              <p className="text-app text-[22px] font-semibold">{value}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <section className="border-app-border bg-surface flex min-h-0 flex-col overflow-hidden rounded-xl border">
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
                  placeholder={t('roomTransfer.filters.search')}
                  className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
                />
              </label>
              <button
                type="button"
                onClick={resetFilters}
                className="border-app-border text-app-muted interactive-muted flex shrink-0 items-center gap-2 rounded-lg border px-3 font-semibold"
              >
                <RotateCcw size={15} />
                <span className="hidden sm:inline">{t('roomTransfer.filters.reset')}</span>
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <Dropdown
                value={status}
                onChange={(value) => {
                  setStatus(value)
                  setPage(1)
                }}
                options={[
                  { value: 'all', label: t('roomTransfer.filters.allStatuses') },
                  ...(['pending', 'approved', 'rejected'] as const).map((value) => ({
                    value,
                    label: t(`roomTransfer.status.${value}`),
                  })),
                ]}
              />
              <Dropdown
                value={currentBuilding}
                onChange={(value) => {
                  setCurrentBuilding(value)
                  setPage(1)
                }}
                options={buildingOptions}
              />
              <Dropdown
                value={desiredBuilding}
                onChange={(value) => {
                  setDesiredBuilding(value)
                  setPage(1)
                }}
                options={buildingOptions}
              />
              <label className="border-app-border bg-surface-muted text-app-muted flex items-center gap-2 rounded-xl border px-2">
                <CalendarDays size={15} className="shrink-0" />
                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => {
                    setFromDate(event.target.value)
                    setPage(1)
                  }}
                  aria-label={t('roomTransfer.filters.fromDate')}
                  className="text-app min-w-0 flex-1 bg-transparent py-2 outline-none"
                />
              </label>
              <label className="border-app-border bg-surface-muted text-app-muted flex items-center gap-2 rounded-xl border px-2">
                <CalendarDays size={15} className="shrink-0" />
                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => {
                    setToDate(event.target.value)
                    setPage(1)
                  }}
                  aria-label={t('roomTransfer.filters.toDate')}
                  className="text-app min-w-0 flex-1 bg-transparent py-2 outline-none"
                />
              </label>
            </div>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[800px] border-collapse text-left">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  {[
                    'index',
                    'requestId',
                    'student',
                    'currentRoom',
                    'desiredRoom',
                    'submittedAt',
                    'status',
                    'actions',
                  ].map((key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`roomTransfer.table.${key}`)}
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
                        {request.currentLocation.room} · {request.currentLocation.floor}
                      </p>
                      <p className="text-app-muted mt-0.5">{request.currentLocation.bed}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-app font-medium">
                        {request.desiredLocation.room} · {request.desiredLocation.floor}
                      </p>
                      <p className="text-app-muted mt-0.5">{request.desiredLocation.bed}</p>
                    </td>
                    <td className="text-app px-3 py-2.5">{formatDateTime(request.submittedAt)}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`${STATUS_CLASS[request.status]} inline-flex rounded-md px-2 py-1 font-semibold`}
                      >
                        {t(`roomTransfer.status.${request.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title={t('common.view')}
                          aria-label={t('common.view')}
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedId(request.id)
                          }}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          title={t('roomTransfer.moreActions')}
                          aria-label={t('roomTransfer.moreActions')}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <MoreVertical size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {pageItems.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-app-muted py-12 text-center">
                      {t('roomTransfer.table.noResults')}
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

        <RequestDetails
          request={selected}
          note={note}
          locale={locale}
          onNoteChange={setNote}
          onApprove={() => updateStatus('approved')}
          onReject={() => updateStatus('rejected')}
          onDownload={() => notify(t('roomTransfer.messages.downloaded'), 'success')}
        />
      </div>
    </div>
  )
}

function RequestDetails({
  request,
  note,
  locale,
  onNoteChange,
  onApprove,
  onReject,
  onDownload,
}: {
  request: RoomTransferRequest | null
  note: string
  locale: string
  onNoteChange: (value: string) => void
  onApprove: () => void
  onReject: () => void
  onDownload: () => void
}) {
  const { t } = useTranslation()
  if (!request) {
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('roomTransfer.details.empty')}
      </aside>
    )
  }
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  return (
    <aside className="border-app-border bg-surface flex min-h-[420px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('roomTransfer.details.title')}</h2>
        <span className={`${STATUS_CLASS[request.status]} rounded-md px-2 py-1 font-semibold`}>
          {t(`roomTransfer.status.${request.status}`)}
        </span>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{request.id}</strong>
          <span className="text-app-muted flex items-center gap-1.5">
            <Clock3 size={14} /> {formatDateTime(request.submittedAt)}
          </span>
        </div>

        <DetailSection title={t('roomTransfer.details.studentInfo')}>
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
            <Info label={t('roomTransfer.details.faculty')} value={request.faculty} />
            <Info label={t('roomTransfer.details.className')} value={request.className} />
            <Info label={t('roomTransfer.details.phone')} value={request.phone} />
            <Info label={t('roomTransfer.details.email')} value={request.email} />
          </dl>
        </DetailSection>

        <DetailSection title={t('roomTransfer.details.transferInfo')}>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <LocationCard
              label={t('roomTransfer.details.currentRoom')}
              location={request.currentLocation}
            />
            <ArrowRight className="text-primary" size={18} />
            <LocationCard
              label={t('roomTransfer.details.desiredRoom')}
              location={request.desiredLocation}
            />
          </div>
        </DetailSection>

        <DetailSection title={t('roomTransfer.details.reason')}>
          <p className="border-app-border bg-surface-muted text-app rounded-lg border p-3 leading-5">
            {request.reason}
          </p>
        </DetailSection>

        <DetailSection
          title={`${t('roomTransfer.details.attachments')} (${request.attachments.length})`}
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
                  <span className={attachment.kind === 'document' ? 'soft-danger' : 'soft-primary'}>
                    <span className="grid h-8 w-8 place-items-center rounded-lg">
                      {attachment.kind === 'document' ? (
                        <FileText size={16} />
                      ) : (
                        <Image size={16} />
                      )}
                    </span>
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
            <p className="text-app-muted">{t('roomTransfer.details.noAttachments')}</p>
          )}
        </DetailSection>

        <DetailSection title={t('roomTransfer.details.history')}>
          <div className="space-y-3">
            {(request.history.length
              ? request.history
              : [
                  {
                    id: 'fallback',
                    labelKey: 'roomTransfer.history.submitted',
                    occurredAt: request.submittedAt,
                    state: 'completed' as const,
                  },
                ]
            ).map((item) => (
              <div key={item.id} className="flex gap-3">
                <span
                  className={`${item.state === 'completed' ? 'bg-primary text-on-primary' : 'border-primary text-primary border'} mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full`}
                >
                  {item.state === 'completed' && <Check size={10} />}
                </span>
                <div>
                  <p className="text-app font-medium">{t(item.labelKey)}</p>
                  {item.occurredAt && (
                    <p className="text-app-muted mt-0.5">{formatDateTime(item.occurredAt)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DetailSection>

        <DetailSection title={t('roomTransfer.details.processingNote')}>
          <textarea
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={t('roomTransfer.details.notePlaceholder')}
            rows={3}
            className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
          />
        </DetailSection>
      </div>
      <div className="border-app-border grid shrink-0 grid-cols-2 gap-3 border-t p-4">
        <Button variant="danger" onClick={onReject} disabled={request.status !== 'pending'}>
          {t('roomTransfer.actions.reject')}
        </Button>
        <Button onClick={onApprove} disabled={request.status !== 'pending'}>
          {t('roomTransfer.actions.approve')}
        </Button>
      </div>
    </aside>
  )
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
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

function LocationCard({
  label,
  location,
}: {
  label: string
  location: RoomTransferRequest['currentLocation']
}) {
  return (
    <div className="border-app-border bg-surface-muted min-w-0 rounded-lg border p-3">
      <p className="text-app-muted">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <Building2 className="text-primary shrink-0" size={16} />
        <strong className="text-app truncate">
          {location.room} · {location.floor}
        </strong>
      </div>
      <p className="text-app-muted mt-1 truncate">
        {location.bed} · {location.building}
      </p>
    </div>
  )
}
