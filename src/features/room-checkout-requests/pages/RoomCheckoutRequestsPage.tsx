/*eslint-disable */
import {
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Download,
  Eye,
  FileText,
  Filter,
  Image,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  BuildingRecord,
  RoomCheckoutExtraCharge,
  RoomCheckoutRequest,
  RoomCheckoutRequestStatus,
  RoomRecord,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { roomApi } from '../../rooms/api/room.api'
import { roomCheckoutRequestApi } from '../api/room-checkout-request.api'
import { useRoomCheckoutRequestsAdmin } from '../hooks/useRoomCheckoutRequestsAdmin'

const STATUS_CLASS: Record<RoomCheckoutRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}

export function RoomCheckoutRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [building, setBuilding] = useState('all')
  const [room, setRoom] = useState('all')
  const [showAdvanced, setShowAdvanced] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [note, setNote] = useState('')
  const [extraCharges, setExtraCharges] = useState<RoomCheckoutExtraCharge[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const debouncedKeyword = useDebounce(keyword, 350)

  useEffect(() => {
    buildingApi
      .getAll({ size: 100 })
      .then((res) => setBuildings(res.content))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (building === 'all') {
      setRooms([])
      return
    }
    roomApi
      .getAll({ buildingId: building, size: 100 })
      .then((res) => setRooms(res.content))
      .catch(() => {})
  }, [building])

  const { items, totalElements, totals, isLoading, error, reload } = useRoomCheckoutRequestsAdmin({
    page: page - 1,
    size: pageSize,
    keyword: debouncedKeyword || undefined,
    status: status === 'all' ? undefined : status,
    building: building === 'all' ? undefined : building,
    room: room === 'all' ? undefined : room,
  })

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  useEffect(() => {
    if (!selectedId && items.length > 0) setSelectedId(items[0].id)
  }, [items, selectedId])

  const selected = items.find((item) => item.id === selectedId) ?? null
  const allPageRowsSelected =
    items.length > 0 && items.every((item) => selectedRows.includes(item.id))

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
    setPage(1)
  }

  const updateStatus = async (nextStatus: 'approved' | 'rejected') => {
    if (!selected) return
    setIsProcessing(true)
    try {
      if (nextStatus === 'approved') {
        await roomCheckoutRequestApi.approve(selected.id, {
          note: note || undefined,
          extraCharges: extraCharges.filter((charge) => charge.title.trim() && charge.amount > 0),
        })
      } else {
        await roomCheckoutRequestApi.reject(selected.id, note)
      }
      setNote('')
      setExtraCharges([])
      await reload()
      notify(
        t(
          nextStatus === 'approved'
            ? 'roomCheckout.messages.approved'
            : 'roomCheckout.messages.rejected',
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
    { value: 'all', label: t('roomCheckout.filters.allBuildings') },
    ...buildings.map((item) => ({ value: item.id, label: item.name })),
  ]
  const roomOptions = [
    { value: 'all', label: t('roomCheckout.filters.allRooms') },
    ...rooms.map((item) => ({ value: item.id, label: item.code })),
  ]

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('roomCheckout.title')}</h1>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <section className="border-app-border bg-surface flex min-h-[560px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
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
                    {
                      value: 'all',
                      label: `${t('roomCheckout.filters.allStatuses')} (${totals.total})`,
                    },
                    ...(['pending', 'approved', 'rejected'] as const).map((value) => ({
                      value,
                      label: `${t(`roomCheckout.status.${value}`)} (${totals[value]})`,
                    })),
                  ]}
                />
                <Dropdown
                  value={building}
                  onChange={(value) => {
                    setBuilding(value)
                    setRoom('all')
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
                <div className="text-app-muted flex items-center px-2">
                  {t('roomCheckout.details.expectedDate')}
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
                            ? Array.from(new Set([...current, ...items.map((item) => item.id)]))
                            : current.filter((id) => !items.some((item) => item.id === id)),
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
                {isLoading && (
                  <tr>
                    <td colSpan={9} className="p-0">
                      <LoadingOverlay />
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  items.map((request, index) => (
                    <tr
                      key={request.id}
                      onClick={() => setSelectedId(request.id)}
                      data-selected={selectedId === request.id || undefined}
                      className="border-app-border cursor-pointer border-t transition"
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
                      <td data-column="index" className="text-app-muted px-3 py-2.5">
                        {(page - 1) * pageSize + index + 1}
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
                      <td className="text-app px-3 py-2.5">
                        {formatDateTime(request.submittedAt)}
                      </td>
                      <td data-column="status" className="px-3 py-2.5">
                        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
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
                {!isLoading && items.length === 0 && (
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
              currentPage={page}
              totalItems={totalElements}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPageChange={setPage}
            />
          </div>
        </section>

        <CheckoutDetails
          request={selected}
          locale={locale}
          isProcessing={isProcessing}
          extraCharges={extraCharges}
          onExtraChargesChange={setExtraCharges}
          onClose={() => setSelectedId('')}
          onApprove={() => void updateStatus('approved')}
          onReject={() => void updateStatus('rejected')}
          onDownload={() => notify(t('roomCheckout.messages.downloaded'), 'success')}
        />
      </div>
    </div>
  )
}

function CheckoutDetails({
  request,
  locale,
  isProcessing,
  extraCharges,
  onExtraChargesChange,
  onClose,
  onApprove,
  onReject,
  onDownload,
}: {
  request: RoomCheckoutRequest | null
  locale: string
  isProcessing: boolean
  extraCharges: RoomCheckoutExtraCharge[]
  onExtraChargesChange: (value: RoomCheckoutExtraCharge[]) => void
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
  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`
  const addCharge = () =>
    onExtraChargesChange([
      ...extraCharges,
      { title: '', relatedAsset: null, amount: 0, note: null },
    ])
  const updateCharge = (index: number, patch: Partial<RoomCheckoutExtraCharge>) =>
    onExtraChargesChange(
      extraCharges.map((charge, chargeIndex) =>
        chargeIndex === index ? { ...charge, ...patch } : charge,
      ),
    )
  const removeCharge = (index: number) =>
    onExtraChargesChange(extraCharges.filter((_, chargeIndex) => chargeIndex !== index))

  return (
    <aside className="border-app-border bg-surface flex min-h-[420px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('roomCheckout.details.title')}</h2>
        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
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
            <InfoRow
              label={t('roomCheckout.details.studentNote')}
              value={request.studentNote || '—'}
            />
          </div>
        </DetailSection>

        <DetailSection
          title={`${t('roomCheckout.details.attachments')} (${request.attachments.length})`}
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
                </a>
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

        {request.status === 'pending' && (
          <DetailSection title={t('roomCheckout.details.extraCharges')}>
            <div className="space-y-2">
              {extraCharges.map((charge, index) => (
                <div
                  key={index}
                  className="border-app-border grid grid-cols-[1fr_1fr_100px_auto] gap-2 rounded-lg border p-2"
                >
                  <input
                    value={charge.title}
                    onChange={(event) => updateCharge(index, { title: event.target.value })}
                    placeholder={t('roomCheckout.details.chargeTitle')}
                    className="border-app-border bg-surface-muted text-app rounded-md border px-2 py-1.5"
                  />
                  <input
                    value={charge.relatedAsset ?? ''}
                    onChange={(event) =>
                      updateCharge(index, { relatedAsset: event.target.value || null })
                    }
                    placeholder={t('roomCheckout.details.chargeAsset')}
                    className="border-app-border bg-surface-muted text-app rounded-md border px-2 py-1.5"
                  />
                  <input
                    type="number"
                    min={0}
                    value={charge.amount || ''}
                    onChange={(event) =>
                      updateCharge(index, { amount: Number(event.target.value) })
                    }
                    placeholder={t('roomCheckout.details.chargeAmount')}
                    className="border-app-border bg-surface-muted text-app rounded-md border px-2 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => removeCharge(index)}
                    aria-label={t('common.delete', { defaultValue: 'Xoá' })}
                    className="text-danger interactive-muted grid place-items-center rounded-md"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addCharge}
                className="border-primary text-primary interactive-muted flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 font-semibold"
              >
                <Plus size={15} /> {t('roomCheckout.details.addCharge')}
              </button>
            </div>
          </DetailSection>
        )}

        {request.status === 'approved' && request.depositAmount !== null && (
          <DetailSection title={t('roomCheckout.details.settlement')}>
            <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
              <InfoRow
                label={t('roomCheckout.details.depositAmount')}
                value={money(request.depositAmount)}
                icon={<Wallet size={15} />}
              />
              <InfoRow
                label={t('roomCheckout.details.outstandingDebt')}
                value={money(request.outstandingDebt ?? 0)}
              />
              <InfoRow
                label={t('roomCheckout.details.depositRefundAmount')}
                value={money(request.depositRefundAmount ?? 0)}
              />
              <InfoRow
                label={t('roomCheckout.details.remainingDebtAfterDeposit')}
                value={money(request.remainingDebtAfterDeposit ?? 0)}
              />
            </div>
            {request.bills.length > 0 && (
              <div className="mt-2 space-y-2">
                {request.bills.map((bill) => (
                  <div
                    key={bill.id}
                    className="border-app-border flex items-center justify-between gap-2 rounded-lg border p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-app truncate font-medium">{bill.title}</p>
                      <p className="text-app-muted">{bill.id}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-app font-semibold">{money(bill.amount)}</span>
                      <span
                        className={`status-badge ${bill.status === 'paid' ? 'soft-success' : 'soft-warning'}`}
                      >
                        {t(`bills.status.${bill.status}`)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DetailSection>
        )}
      </div>
      <div className="border-app-border grid shrink-0 grid-cols-3 gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.close')}
        </Button>
        <PermissionGate permission={PERMISSIONS.ROOM_CHECKOUT_PROCESS}>
          <Button
            variant="danger"
            onClick={onReject}
            disabled={isProcessing || request.status !== 'pending'}
          >
            {t('roomCheckout.actions.reject')}
          </Button>
          <Button onClick={onApprove} disabled={isProcessing || request.status !== 'pending'}>
            {t('roomCheckout.actions.approve')}
          </Button>
        </PermissionGate>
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
