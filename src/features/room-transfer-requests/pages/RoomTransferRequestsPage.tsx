/*eslint-disable */
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Download,
  FileText,
  Image,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { BuildingRecord, RoomTransferRequest } from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { roomTransferRequestApi } from '../api/room-transfer-request.api'
import { RoomTransferRequestsTable } from '../components/RoomTransferRequestsTable'
import { STATUS_CLASS } from '../constants'
import { useRoomTransferRequestsAdmin } from '../hooks/useRoomTransferRequestsAdmin'

export function RoomTransferRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [currentBuilding, setCurrentBuilding] = useState('all')
  const [desiredBuilding, setDesiredBuilding] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [note, setNote] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const debouncedKeyword = useDebounce(keyword, 350)

  useEffect(() => {
    buildingApi
      .getAll({ size: 100 })
      .then((res) => setBuildings(res.content))
      .catch(() => {})
  }, [])

  const { items, totalElements, totals, isLoading, error, reload } = useRoomTransferRequestsAdmin({
    page: page - 1,
    size: pageSize,
    keyword: debouncedKeyword || undefined,
    status: status === 'all' ? undefined : status,
    currentBuilding: currentBuilding === 'all' ? undefined : currentBuilding,
    desiredBuilding: desiredBuilding === 'all' ? undefined : desiredBuilding,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  })

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  useEffect(() => {
    if (!selectedId && items.length > 0) setSelectedId(items[0].id)
  }, [items, selectedId])

  const selected = items.find((request) => request.id === selectedId) ?? null

  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setCurrentBuilding('all')
    setDesiredBuilding('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const updateStatus = async (nextStatus: 'approved' | 'rejected') => {
    if (!selected) return
    setIsProcessing(true)
    try {
      if (nextStatus === 'approved') await roomTransferRequestApi.approve(selected.id, note)
      else await roomTransferRequestApi.reject(selected.id, note)
      setNote('')
      await reload()
      notify(
        t(
          nextStatus === 'approved'
            ? 'roomTransfer.messages.approved'
            : 'roomTransfer.messages.rejected',
        ),
        nextStatus === 'approved' ? 'success' : 'warning',
      )
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const buildingOptions = [
    { value: 'all', label: t('roomTransfer.filters.all') },
    ...buildings.map((building) => ({ value: building.id, label: building.name })),
  ]
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('roomTransfer.title')}</h1>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <section className="border-app-border bg-surface flex min-h-0 flex-col overflow-hidden rounded-xl border">
          <div className="border-app-border shrink-0 space-y-2 border-b p-3">
            <div className="flex gap-2">
              <label className="focus-group border-app-border bg-surface flex min-w-0 flex-1 items-center rounded-lg border px-3">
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
                  {
                    value: 'all',
                    label: `${t('roomTransfer.filters.allStatuses')} (${totals.total})`,
                  },
                  ...(['pending', 'approved', 'rejected'] as const).map((value) => ({
                    value,
                    label: `${t(`roomTransfer.status.${value}`)} (${totals[value]})`,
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

          <RoomTransferRequestsTable
            requests={items}
            totalItems={totalElements}
            isLoading={isLoading}
            selectedId={selectedId}
            page={page}
            pageSize={pageSize}
            locale={locale}
            onSelect={setSelectedId}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </section>

        <RequestDetails
          request={selected}
          note={note}
          locale={locale}
          isProcessing={isProcessing}
          onNoteChange={setNote}
          onApprove={() => void updateStatus('approved')}
          onReject={() => void updateStatus('rejected')}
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
  isProcessing,
  onNoteChange,
  onApprove,
  onReject,
  onDownload,
}: {
  request: RoomTransferRequest | null
  note: string
  locale: string
  isProcessing: boolean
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
        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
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
                <a
                  key={attachment.id}
                  href={attachment.url ?? '#'}
                  target="_blank"
                  rel="noreferrer"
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
                </a>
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
        <PermissionGate permission={PERMISSIONS.ROOM_TRANSFER_PROCESS}>
          <Button
            variant="danger"
            onClick={onReject}
            disabled={isProcessing || request.status !== 'pending'}
          >
            {t('roomTransfer.actions.reject')}
          </Button>
          <Button onClick={onApprove} disabled={isProcessing || request.status !== 'pending'}>
            {t('roomTransfer.actions.approve')}
          </Button>
        </PermissionGate>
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
