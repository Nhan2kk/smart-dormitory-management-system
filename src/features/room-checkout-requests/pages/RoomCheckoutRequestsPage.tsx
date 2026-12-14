import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
/*eslint-disable */
import {
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Download,
  FileText,
  Image,
  ShieldAlert,
  X,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import { useSearchParams } from 'react-router'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PageSkeleton,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonTablePanel,
  RefreshButton,
  StayTermDropdown,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  ApiError,
  BuildingRecord,
  RoomCheckoutInspectBody,
  RoomCheckoutRequest,
  RoomRecord,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { roomApi } from '../../rooms/api/room.api'
import {
  roomCheckoutRequestApi,
  type RoomCheckoutApproveBody,
} from '../api/room-checkout-request.api'
import { CheckoutInspectionModal } from '../components/CheckoutInspectionModal'
import { CheckoutRefundModal } from '../components/CheckoutRefundModal'
import { CheckoutScheduleModal } from '../components/CheckoutScheduleModal'
import { CheckoutForceCompleteModal } from '../components/CheckoutForceCompleteModal'
import { CheckoutRefundSummary } from '../components/CheckoutRefundSummary'
import { RoomCheckoutRequestsTable } from '../components/RoomCheckoutRequestsTable'
import type { DataTableSort } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { CHECKOUT_STATUS_CLASS as STATUS_CLASS, CHECKOUT_STATUS_VALUES } from '../constants'
import { useRoomCheckoutRequestsAdmin } from '../hooks/useRoomCheckoutRequestsAdmin'
import { formatDate, formatDateTime } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'

const STATUS_VALUES = CHECKOUT_STATUS_VALUES

export function RoomCheckoutRequestsPage() {
  const [searchParams] = useSearchParams()
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [linkedRequest, setLinkedRequest] = useState<RoomCheckoutRequest | null>(null)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('pending')
  const [building, setBuilding] = useState('all')
  const [room, setRoom] = useState('all')
  // Loại yêu cầu: tất cả / sinh viên tự gửi / Hết kỳ (thẻ bảng điều khiển mở với ?requestType=term_end).
  const [requestType, setRequestType] = useState(() => searchParams.get('requestType') ?? 'all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [note, setNote] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [inspectOpen, setInspectOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [forceCompleteOpen, setForceCompleteOpen] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const debouncedKeyword = useDebounce(keyword, 350)
  const [stayTerm, setStayTerm] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)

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

  const { items, totalElements, isLoading, error, reload } = useRoomCheckoutRequestsAdmin(
    {
      page: page - 1,
      size: pageSize,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
      building: building === 'all' ? undefined : building,
      room: room === 'all' ? undefined : room,
      requestType: requestType === 'all' ? undefined : requestType,
      stayTermId: stayTerm || undefined,
      ...sortQuery(sort),
    },
    stayTerms.ready,
  )

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  useEffect(() => {
    const id = searchParams.get('id')
    if (!id) return
    setSelectedId(id)
    void roomCheckoutRequestApi
      .getById(id)
      .then(setLinkedRequest)
      .catch(() => setLinkedRequest(null))
  }, [searchParams])

  // Sinh viên vừa gửi/thanh toán (thông báo realtime) → tải lại danh sách và yêu cầu đang mở.
  useNotifyRefresh([ROUTE_PATHS.roomCheckoutRequests], () => {
    void reload()
    if (linkedRequest) {
      void roomCheckoutRequestApi
        .getById(linkedRequest.id)
        .then(setLinkedRequest)
        .catch(() => undefined)
    }
  })

  const selected =
    items.find((item) => item.id === selectedId) ??
    (linkedRequest?.id === selectedId ? linkedRequest : null)

  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`

  /** Tiếp nhận: chốt ngày kiểm tra phòng, BE gửi ngày này về cho sinh viên. */
  const handleAccept = async (inspectionDate: string, acceptNote: string) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomCheckoutRequestApi.accept(selected.id, { inspectionDate, note: acceptNote })
      setScheduleOpen(false)
      await reload()
      notify(t('roomCheckout.messages.accepted'), 'success')
    } catch (e) {
      notify(
        getErrorMessage(e),
        (e as ApiError).code === 'INSPECTION_DATE_INVALID' ? 'warning' : 'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const handleInspect = async (body: RoomCheckoutInspectBody) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      const result = await roomCheckoutRequestApi.inspect(selected.id, body)
      setInspectOpen(false)
      await reload()
      notify(
        t(
          result.status === 'awaiting_settlement'
            ? 'roomCheckout.messages.inspectedAwaitingSettlement'
            : 'roomCheckout.messages.inspected',
        ),
        'success',
      )
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      // Để modal biết mà tải lại preview (vd nợ vừa thay đổi)
      throw e
    } finally {
      setIsProcessing(false)
    }
  }

  const handleApprove = async (body: RoomCheckoutApproveBody) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomCheckoutRequestApi.approve(selected.id, body)
      setRefundOpen(false)
      await reload()
      notify(t('roomCheckout.messages.approved'), 'success')
    } catch (e) {
      if ((e as ApiError).code === 'SETTLEMENT_NOT_COMPLETED') {
        // Sinh viên chưa trả xong: không phải lỗi hệ thống, đóng modal và tải lại trạng thái mới
        setRefundOpen(false)
        notify(getErrorMessage(e), 'warning')
        await reload()
      } else {
        notify(getErrorMessage(e), 'error')
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomCheckoutRequestApi.reject(selected.id, note)
      setNote('')
      await reload()
      notify(t('roomCheckout.messages.rejected'), 'warning')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleForceComplete = async (reason: string) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomCheckoutRequestApi.forceComplete(selected.id, reason)
      setForceCompleteOpen(false)
      await reload()
      notify(t('roomCheckout.messages.forceCompleted'), 'success')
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

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('roomCheckout.title')} actions={['w-28']} />
        <SkeletonTablePanel toolbar columns={8} className="min-h-[560px] flex-1 xl:min-h-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('roomCheckout.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="room-checkout-requests.list" disabled={isLoading} />
          <RefreshButton onClick={() => void reload()} loading={isLoading} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <SearchToolbar<{ status: string; building: string; room: string; requestType: string }>
            className="border-app-border shrink-0 border-b p-3"
            keyword={keyword}
            onSearch={(value) => {
              setKeyword(value)
              setPage(1)
            }}
            hideActiveChips
            placeholder={t('roomCheckout.filters.search')}
            leading={
              <StayTermDropdown
                filter={stayTerms}
                value={stayTerm}
                onChange={(value) => {
                  setStayTerm(value)
                  setPage(1)
                }}
              />
            }
            filters={{ status, building, room, requestType }}
            defaultFilters={{ status: 'pending', building: 'all', room: 'all', requestType: 'all' }}
            onApply={(next) => {
              setStatus(next.status)
              setRequestType(next.requestType)
              setBuilding(next.building)
              setRoom(next.building === building ? next.room : 'all')
              setPage(1)
            }}
            activeChips={[
              ...(status !== 'all'
                ? [{ key: 'status' as const, label: t(`roomCheckout.status.${status}`) }]
                : []),
              ...(requestType !== 'all'
                ? [
                    {
                      key: 'requestType' as const,
                      label: t(`roomCheckout.requestType.${requestType}`),
                    },
                  ]
                : []),
              ...(building !== 'all'
                ? [
                    {
                      key: 'building' as const,
                      label: buildings.find((item) => item.id === building)?.name ?? building,
                    },
                  ]
                : []),
              ...(room !== 'all'
                ? [
                    {
                      key: 'room' as const,
                      label: rooms.find((item) => item.id === room)?.code ?? room,
                    },
                  ]
                : []),
            ]}
            renderFields={(draft, setField) => (
              <>
                <SearchSelect
                  label={t('searchToolbar.fields.status')}
                  value={draft.status}
                  onChange={(value) => setField('status', value)}
                  options={[
                    {
                      value: 'all',
                      label: t('roomCheckout.filters.allStatuses'),
                    },
                    ...STATUS_VALUES.map((value) => ({
                      value,
                      label: t(`roomCheckout.status.${value}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('roomCheckout.requestType.label')}
                  value={draft.requestType}
                  onChange={(value) => setField('requestType', value)}
                  options={[
                    { value: 'all', label: t('roomCheckout.requestType.all') },
                    { value: 'normal', label: t('roomCheckout.requestType.normal') },
                    { value: 'term_end', label: t('roomCheckout.requestType.term_end') },
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.building')}
                  value={draft.building}
                  onChange={(value) => {
                    setField('building', value)
                    setField('room', 'all')
                  }}
                  options={buildingOptions}
                />
                {/* Danh sách phòng tải theo tòa đang áp dụng; đổi tòa thì chọn phòng sau khi áp dụng. */}
                <SearchSelect
                  label={t('searchToolbar.fields.room')}
                  value={draft.room}
                  onChange={(value) => setField('room', value)}
                  options={draft.building === building ? roomOptions : roomOptions.slice(0, 1)}
                />
              </>
            )}
          />

          <RoomCheckoutRequestsTable
            items={items}
            isLoading={isLoading}
            page={page}
            pageSize={pageSize}
            totalItems={totalElements}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setPage(1)
            }}
            layoutScope={user?.id ?? ''}
            onSelect={setSelectedId}
            formatDate={formatDate}
            formatDateTime={formatDateTime}
          />
        </section>
      </div>

      {selected && selectedId && (
        <div
          className="mobile-overlay fixed inset-0 z-40 flex items-center justify-center p-4"
          onMouseDown={() => setSelectedId('')}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl min-h-0"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <CheckoutDetails
              request={selected}
              locale={locale}
              note={note}
              money={money}
              isProcessing={isProcessing}
              onNoteChange={setNote}
              onClose={() => setSelectedId('')}
              onAccept={() => setScheduleOpen(true)}
              onInspect={() => setInspectOpen(true)}
              onApprove={() => setRefundOpen(true)}
              onReject={() => void handleReject()}
              onForceComplete={() => setForceCompleteOpen(true)}
            />
          </div>
        </div>
      )}

      {scheduleOpen && selected && (
        <CheckoutScheduleModal
          request={selected}
          formatDate={formatDate}
          isSubmitting={isProcessing}
          onClose={() => setScheduleOpen(false)}
          onSubmit={(date, acceptNote) => void handleAccept(date, acceptNote)}
        />
      )}
      {inspectOpen && selected && (
        <CheckoutInspectionModal
          requestId={selected.id}
          money={money}
          isSubmitting={isProcessing}
          onClose={() => setInspectOpen(false)}
          onSubmit={handleInspect}
        />
      )}
      {refundOpen && selected && (
        <CheckoutRefundModal
          request={selected}
          money={money}
          formatDate={formatDate}
          isSubmitting={isProcessing}
          onClose={() => setRefundOpen(false)}
          onSubmit={handleApprove}
        />
      )}
      {forceCompleteOpen && selected && (
        <CheckoutForceCompleteModal
          isSubmitting={isProcessing}
          onClose={() => setForceCompleteOpen(false)}
          onSubmit={(reason) => void handleForceComplete(reason)}
        />
      )}
    </div>
  )
}

function CheckoutDetails({
  request,
  locale,
  note,
  money,
  isProcessing,
  onNoteChange,
  onClose,
  onAccept,
  onInspect,
  onApprove,
  onReject,
  onForceComplete,
}: {
  request: RoomCheckoutRequest | null
  locale: string
  note: string
  money: (value: number) => string
  isProcessing: boolean
  onNoteChange: (value: string) => void
  onClose: () => void
  onAccept: () => void
  onInspect: () => void
  onApprove: () => void
  onReject: () => void
  onForceComplete: () => void
}) {
  const { t } = useTranslation()
  if (!request) {
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('roomCheckout.details.empty')}
      </aside>
    )
  }
  const dateTime = (value: string) => formatDateTime(new Date(value))
  const date = formatDate(new Date(`${request.expectedCheckoutDate}T00:00:00`))
  const formatInspectionDate = (value: string) => formatDate(new Date(`${value}T00:00:00`))
  // Còn giữ giường: đã duyệt nhưng chưa đến hết ngày trả phòng, hoặc đang chờ sinh viên tất toán
  const canForceComplete =
    request.status === 'awaiting_settlement' ||
    (request.status === 'approved' && request.vacatedAt === null)
  const hasSettlement =
    request.rentRefundAmount !== null ||
    (request.compensationAmount !== null && request.compensationAmount > 0) ||
    request.bills.length > 0

  return (
    <aside className="border-app-border bg-surface flex min-h-0 w-full max-w-full flex-col overflow-hidden rounded-xl border shadow-2xl">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('roomCheckout.details.title')}</h2>
        <div className="flex items-center gap-2">
          <span className={`${STATUS_CLASS[request.status]} status-badge`}>
            {t(`roomCheckout.status.${request.status}`)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{request.id}</strong>
          <span className="text-app-muted flex items-center gap-1.5">
            <Clock3 size={14} /> {dateTime(request.submittedAt)}
          </span>
        </div>

        {request.status === 'inspection_scheduled' && request.inspectionDate && (
          <div className="soft-primary rounded-lg p-3 leading-5">
            {t('roomCheckout.details.inspectionScheduledNotice', {
              date: formatInspectionDate(request.inspectionDate),
            })}
          </div>
        )}
        {request.status === 'inspected' && (
          <div className="soft-accent rounded-lg p-3 leading-5">
            {t('roomCheckout.details.inspectedNotice')}
          </div>
        )}
        {request.status === 'awaiting_settlement' && (
          <div className="soft-warning rounded-lg p-3 leading-5">
            {t('roomCheckout.details.awaitingSettlementNotice')}
          </div>
        )}
        {request.status === 'approved' && request.vacatedAt === null && (
          <div className="soft-primary rounded-lg p-3 leading-5">
            {t('roomCheckout.details.approvedHoldingNotice', { date })}
          </div>
        )}
        {request.status === 'approved' && request.vacatedAt !== null && (
          <div className="soft-success rounded-lg p-3 leading-5">
            {t('roomCheckout.details.vacatedNotice', { time: dateTime(request.vacatedAt) })}
          </div>
        )}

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
                {t('common.bedValue', { code: request.bed })} · {request.building}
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
              label={t('roomCheckout.details.preferredInspectionDate')}
              value={
                request.preferredInspectionDate
                  ? formatInspectionDate(request.preferredInspectionDate)
                  : '—'
              }
              icon={<CalendarDays size={15} />}
            />
            {request.inspectionDate && (
              <InfoRow
                label={t('roomCheckout.details.inspectionDate')}
                value={formatInspectionDate(request.inspectionDate)}
                icon={<CalendarDays size={15} />}
              />
            )}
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
                <FilePreviewLink
                  key={attachment.id}
                  href={attachment.url ?? '#'}
                  fileName={attachment.name}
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
                </FilePreviewLink>
              ))}
            </div>
          ) : (
            <p className="text-app-muted">{t('roomCheckout.details.noAttachments')}</p>
          )}
        </DetailSection>

        <DetailSection title={t('roomCheckout.details.history')}>
          <div className="space-y-3">
            {/* Mới nhất ở trên, cũ nhất ở dưới */}
            {[...request.history].reverse().map((item) => (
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

        {request.assetEvaluations.length > 0 && (
          <DetailSection title={t('roomCheckout.details.assetEvaluations')}>
            <div className="space-y-2">
              {request.assetEvaluations.map((evaluation) => (
                <div
                  key={evaluation.assetId}
                  className="border-app-border bg-surface-muted rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-app">{evaluation.assetName}</strong>
                    <span
                      className={`${evaluation.status === 'issue' ? 'soft-danger' : 'soft-success'} status-badge`}
                    >
                      {t(`roomTransfer.assetStatus.${evaluation.status}`)}
                    </span>
                  </div>
                  {evaluation.note && <p className="text-app-muted mt-1.5">{evaluation.note}</p>}
                  {evaluation.costAmount !== null && evaluation.costAmount > 0 && (
                    <p className="text-app mt-1.5 font-semibold">
                      {money(evaluation.costAmount)}
                      {evaluation.costResponsibility && (
                        <span className="text-app-muted ml-1 font-normal">
                          (
                          {t(
                            `supportMaintenance.costResponsibility.${evaluation.costResponsibility}`,
                          )}
                          )
                        </span>
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </DetailSection>
        )}

        {hasSettlement && (
          <DetailSection title={t('roomCheckout.details.settlement')}>
            <div className="space-y-2">
              <CheckoutRefundSummary
                request={request}
                money={money}
                dateTime={dateTime}
                locale={locale}
              />
              {request.compensationAmount !== null && request.compensationAmount > 0 && (
                <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
                  <InfoRow
                    label={t('roomCheckout.details.compensationAmount')}
                    value={money(request.compensationAmount)}
                  />
                </div>
              )}
              {request.bills.map((bill) => (
                <div
                  key={bill.id}
                  className="border-app-border flex items-center justify-between gap-2 rounded-lg border p-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-app truncate font-medium">{bill.title}</p>
                    <p className="text-app-muted truncate">
                      {bill.status === 'paid' && bill.paymentMethod ? bill.paymentMethod : bill.id}
                    </p>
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
          </DetailSection>
        )}

        {request.forcedCompletionNote && (
          <div className="soft-accent flex items-start gap-2 rounded-lg p-3">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{t('roomCheckout.details.forcedCompletion')}</p>
              <p className="mt-0.5">{request.forcedCompletionNote}</p>
            </div>
          </div>
        )}

        {request.status === 'pending' && (
          <DetailSection title={t('roomCheckout.details.processingNote')}>
            <textarea
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              placeholder={t('roomCheckout.details.notePlaceholder')}
              rows={3}
              className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
            />
          </DetailSection>
        )}
      </div>
      <div className="border-app-border grid shrink-0 grid-cols-3 gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.close')}
        </Button>
        <PermissionGate permission={PERMISSIONS.ROOM_CHECKOUT_PROCESS}>
          {request.status === 'pending' && (
            <>
              <Button variant="danger" onClick={onReject} disabled={isProcessing}>
                {t('roomCheckout.actions.reject')}
              </Button>
              <Button onClick={onAccept} disabled={isProcessing}>
                {t('roomCheckout.actions.accept')}
              </Button>
            </>
          )}
          {request.status === 'inspection_scheduled' && (
            <Button className="col-span-2" onClick={onInspect} disabled={isProcessing}>
              {t('roomCheckout.actions.inspect')}
            </Button>
          )}
          {request.status === 'inspected' && (
            <Button className="col-span-2" onClick={onApprove} disabled={isProcessing}>
              {t('roomCheckout.actions.refundAndApprove')}
            </Button>
          )}
          {request.status === 'awaiting_settlement' && (
            <>
              <Button disabled>{t('roomCheckout.actions.approve')}</Button>
              <Button variant="secondary" onClick={onForceComplete} disabled={isProcessing}>
                {t('roomCheckout.actions.forceComplete')}
              </Button>
            </>
          )}
          {request.status === 'approved' && canForceComplete && (
            <Button
              variant="secondary"
              className="col-span-2"
              onClick={onForceComplete}
              disabled={isProcessing}
            >
              {t('roomCheckout.actions.forceComplete')}
            </Button>
          )}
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
