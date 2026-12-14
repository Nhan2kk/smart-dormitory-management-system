import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
/*eslint-disable */
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  Clock3,
  Download,
  FileText,
  Image,
  ShieldAlert,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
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
  PriceDifferencePreview,
  RefundRecipientCard,
  SearchDateRange,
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
import type { BuildingRecord, DataTableSort, RoomTransferRequest } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { buildingApi } from '../../buildings/api/building.api'
import {
  isTransferAwaitingProcessing,
  roomTransferRequestApi,
  type RoomTransferInspectBody,
  type RoomTransferRefundProof,
  type RoomTransferPricePreview,
} from '../api/room-transfer-request.api'
import { RoomTransferRequestsTable } from '../components/RoomTransferRequestsTable'
import { RefundProofModal } from '../components/RefundProofModal'
import { TransferInspectionModal } from '../components/TransferInspectionModal'
import { TransferScheduleModal } from '../components/TransferScheduleModal'
import { STATUS_CLASS } from '../constants'
import {
  TRANSFER_STATUS_VALUES as STATUS_VALUES,
  useRoomTransferRequestsAdmin,
} from '../hooks/useRoomTransferRequestsAdmin'
import { formatDate, formatDateTime } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'

type TransferFilters = {
  status: string
  currentBuilding: string
  desiredBuilding: string
  fromDate: string
  toDate: string
}

const DEFAULT_TRANSFER_FILTERS: TransferFilters = {
  status: 'pending',
  currentBuilding: 'all',
  desiredBuilding: 'all',
  fromDate: '',
  toDate: '',
}

export function RoomTransferRequestsPage() {
  const [searchParams] = useSearchParams()
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [linkedRequest, setLinkedRequest] = useState<RoomTransferRequest | null>(null)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('pending')
  const [currentBuilding, setCurrentBuilding] = useState('all')
  const [desiredBuilding, setDesiredBuilding] = useState('all')
  const [stayTerm, setStayTerm] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [note, setNote] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [refundModal, setRefundModal] = useState<'approve' | 'markRefunded' | null>(null)
  const [stepModal, setStepModal] = useState<'schedule' | 'inspect' | null>(null)
  const [pricePreview, setPricePreview] = useState<RoomTransferPricePreview | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`
  const debouncedKeyword = useDebounce(keyword, 350)

  useEffect(() => {
    buildingApi
      .getAll({ size: 100 })
      .then((res) => setBuildings(res.content))
      .catch(() => {})
  }, [])

  const dateRange = stayTerms.dateRange(stayTerm, fromDate, toDate)
  const { items, totalElements, isLoading, error, reload } = useRoomTransferRequestsAdmin(
    {
      page: page - 1,
      size: pageSize,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
      currentBuilding: currentBuilding === 'all' ? undefined : currentBuilding,
      desiredBuilding: desiredBuilding === 'all' ? undefined : desiredBuilding,
      fromDate: dateRange.from,
      toDate: dateRange.to,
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
    void roomTransferRequestApi
      .getById(id)
      .then(setLinkedRequest)
      .catch(() => setLinkedRequest(null))
  }, [searchParams])

  // Sinh viên vừa gửi / tất toán (thông báo realtime) → tải lại danh sách và yêu cầu đang mở.
  useNotifyRefresh([ROUTE_PATHS.roomTransferRequests], () => {
    void reload()
    if (linkedRequest) {
      void roomTransferRequestApi
        .getById(linkedRequest.id)
        .then(setLinkedRequest)
        .catch(() => undefined)
    }
  })

  const selected =
    items.find((request) => request.id === selectedId) ??
    (linkedRequest?.id === selectedId ? linkedRequest : null)

  useEffect(() => {
    if (!selected || !isTransferAwaitingProcessing(selected.status)) {
      setPricePreview(null)
      return
    }
    let cancelled = false
    setIsLoadingPreview(true)
    roomTransferRequestApi
      .previewPriceAdmin(selected.id)
      .then((preview) => {
        if (!cancelled) setPricePreview(preview)
      })
      .catch(() => {
        if (!cancelled) setPricePreview(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected?.id, selected?.status])

  const handleReject = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      syncLinked(await roomTransferRequestApi.reject(selected.id, note))
      setNote('')
      await reload()
      notify(t('roomTransfer.messages.rejected'), 'warning')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleApprove = async (refund?: RoomTransferRefundProof) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      syncLinked(await roomTransferRequestApi.approve(selected.id, note, refund))
      setNote('')
      setRefundModal(null)
      await reload()
      notify(t('roomTransfer.messages.approved'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  /** Cập nhật lại bản ghi đang mở khi nó được mở từ link (không nằm trong trang hiện tại của bảng). */
  const syncLinked = (updated: RoomTransferRequest) => {
    setLinkedRequest((current) => (current?.id === updated.id ? updated : current))
  }

  const handleAccept = async (inspectionDate: string, acceptNote: string) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      syncLinked(await roomTransferRequestApi.accept(selected.id, inspectionDate, acceptNote))
      setStepModal(null)
      await reload()
      notify(t('roomTransfer.messages.accepted'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleInspect = async (body: RoomTransferInspectBody) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      syncLinked(await roomTransferRequestApi.inspect(selected.id, body))
      setStepModal(null)
      await reload()
      notify(t('roomTransfer.messages.inspected'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      throw e
    } finally {
      setIsProcessing(false)
    }
  }

  // Phòng mới rẻ hơn (KTX phải hoàn trả) → bắt buộc nhập chứng từ đã hoàn trả trước khi duyệt
  const requestApprove = () => {
    if (pricePreview?.refundAmount && pricePreview.refundAmount > 0) {
      setRefundModal('approve')
      return
    }
    void handleApprove()
  }

  const handleMarkRefunded = async (refund: RoomTransferRefundProof) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomTransferRequestApi.markRefunded(selected.id, refund)
      setRefundModal(null)
      await reload()
      notify(t('roomTransfer.messages.refunded'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const buildingName = (id: string) => buildings.find((item) => item.id === id)?.name ?? id
  const buildingOptions = [
    { value: 'all', label: t('roomTransfer.filters.all') },
    ...buildings.map((building) => ({ value: building.id, label: building.name })),
  ]
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
        <SkeletonPageHeader title={t('roomTransfer.title')} actions={['w-28']} />
        <SkeletonTablePanel toolbar columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('roomTransfer.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="room-transfer-requests.list" disabled={isLoading} />
          <RefreshButton onClick={() => void reload()} loading={isLoading} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
          <SearchToolbar<TransferFilters>
            className="border-app-border shrink-0 border-b p-3"
            keyword={keyword}
            onSearch={(value) => {
              setKeyword(value)
              setPage(1)
            }}
            hideActiveChips
            placeholder={t('roomTransfer.filters.search')}
            filters={{ status, currentBuilding, desiredBuilding, fromDate, toDate }}
            defaultFilters={DEFAULT_TRANSFER_FILTERS}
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
            onApply={(next) => {
              setStatus(next.status)
              setCurrentBuilding(next.currentBuilding)
              setDesiredBuilding(next.desiredBuilding)
              setFromDate(next.fromDate)
              setToDate(next.toDate)
              setPage(1)
            }}
            activeChips={[
              ...(status !== 'all'
                ? [{ key: 'status' as const, label: t(`roomTransfer.status.${status}`) }]
                : []),
              ...(currentBuilding !== 'all'
                ? [
                    {
                      key: 'currentBuilding' as const,
                      label: `${t('searchToolbar.fields.currentBuilding')}: ${buildingName(currentBuilding)}`,
                    },
                  ]
                : []),
              ...(desiredBuilding !== 'all'
                ? [
                    {
                      key: 'desiredBuilding' as const,
                      label: `${t('searchToolbar.fields.desiredBuilding')}: ${buildingName(desiredBuilding)}`,
                    },
                  ]
                : []),
              ...(fromDate
                ? [{ key: 'fromDate' as const, label: `${t('searchToolbar.from')} ${fromDate}` }]
                : []),
              ...(toDate
                ? [{ key: 'toDate' as const, label: `${t('searchToolbar.to')} ${toDate}` }]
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
                      label: t('roomTransfer.filters.allStatuses'),
                    },
                    ...STATUS_VALUES.map((value) => ({
                      value,
                      label: t(`roomTransfer.status.${value}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.currentBuilding')}
                  value={draft.currentBuilding}
                  onChange={(value) => setField('currentBuilding', value)}
                  options={buildingOptions}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.desiredBuilding')}
                  value={draft.desiredBuilding}
                  onChange={(value) => setField('desiredBuilding', value)}
                  options={buildingOptions}
                />
                <SearchDateRange
                  label={t('searchToolbar.fields.dateRange')}
                  from={draft.fromDate}
                  to={draft.toDate}
                  onFromChange={(value) => setField('fromDate', value)}
                  onToChange={(value) => setField('toDate', value)}
                />
              </>
            )}
          />

          <RoomTransferRequestsTable
            requests={items}
            totalItems={totalElements}
            isLoading={isLoading}
            layoutScope={user?.id ?? ''}
            page={page}
            pageSize={pageSize}
            locale={locale}
            onSelect={setSelectedId}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setPage(1)
            }}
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
            <RequestDetails
              request={selected}
              note={note}
              locale={locale}
              money={money}
              isProcessing={isProcessing}
              pricePreview={pricePreview}
              isLoadingPreview={isLoadingPreview}
              onNoteChange={setNote}
              onClose={() => setSelectedId('')}
              onApprove={requestApprove}
              onAccept={() => setStepModal('schedule')}
              onInspect={() => setStepModal('inspect')}
              onReject={() => void handleReject()}
              onMarkRefunded={() => setRefundModal('markRefunded')}
            />
          </div>
        </div>
      )}

      {stepModal === 'schedule' && selected && (
        <TransferScheduleModal
          request={selected}
          formatDate={(value) => formatDate(new Date(`${value}T00:00:00`))}
          isSubmitting={isProcessing}
          onClose={() => setStepModal(null)}
          onSubmit={(date, acceptNote) => void handleAccept(date, acceptNote)}
        />
      )}

      {stepModal === 'inspect' && selected && (
        <TransferInspectionModal
          requestId={selected.id}
          money={money}
          isSubmitting={isProcessing}
          onClose={() => setStepModal(null)}
          onSubmit={handleInspect}
        />
      )}

      {refundModal && selected && (
        <RefundProofModal
          mode={refundModal}
          refundAmount={
            (refundModal === 'approve' ? pricePreview?.refundAmount : selected.refundAmount) ?? 0
          }
          pricePreview={refundModal === 'approve' ? pricePreview : null}
          recipient={selected.refundRecipient}
          money={money}
          isSubmitting={isProcessing}
          onClose={() => setRefundModal(null)}
          onSubmit={(refund) =>
            void (refundModal === 'approve' ? handleApprove(refund) : handleMarkRefunded(refund))
          }
        />
      )}
    </div>
  )
}

function RequestDetails({
  request,
  note,
  money,
  isProcessing,
  pricePreview,
  isLoadingPreview,
  onNoteChange,
  onClose,
  onApprove,
  onAccept,
  onInspect,
  onReject,
  onMarkRefunded,
}: {
  request: RoomTransferRequest | null
  note: string
  locale: string
  money: (value: number) => string
  isProcessing: boolean
  pricePreview: RoomTransferPricePreview | null
  isLoadingPreview: boolean
  onNoteChange: (value: string) => void
  onClose: () => void
  onApprove: () => void
  onAccept: () => void
  onInspect: () => void
  onReject: () => void
  onMarkRefunded: () => void
}) {
  const { t } = useTranslation()
  if (!request) {
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('roomTransfer.details.empty')}
      </aside>
    )
  }

  return (
    <aside className="border-app-border bg-surface flex min-h-0 w-full max-w-full flex-col overflow-hidden rounded-xl border shadow-2xl">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('roomTransfer.details.title')}</h2>
        <div className="flex items-center gap-2">
          <span className={`${STATUS_CLASS[request.status]} status-badge`}>
            {t(`roomTransfer.status.${request.status}`)}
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

        {(request.preferredInspectionDate || request.inspectionDate) && (
          <DetailSection title={t('roomTransfer.details.inspection')}>
            <dl className="border-app-border bg-surface-muted grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border p-3">
              <Info
                label={t('roomTransfer.details.preferredInspectionDate')}
                value={
                  request.preferredInspectionDate
                    ? formatDate(request.preferredInspectionDate)
                    : '—'
                }
              />
              <Info
                label={t('roomTransfer.details.inspectionDate')}
                value={request.inspectionDate ? formatDate(request.inspectionDate) : '—'}
              />
              {request.inspectionScheduledBy && (
                <Info
                  label={t('roomTransfer.details.inspectionScheduledBy')}
                  value={request.inspectionScheduledBy}
                />
              )}
              {request.inspectionCompletedBy && (
                <Info
                  label={t('roomTransfer.details.inspectionCompletedBy')}
                  value={request.inspectionCompletedBy}
                />
              )}
            </dl>
            {request.status === 'inspected' && (
              <p className="text-app-muted mt-2">
                {request.compensationAmount
                  ? `${t('roomTransfer.details.compensationAmount')}: ${money(request.compensationAmount)}`
                  : t('roomTransfer.details.noCompensation')}
              </p>
            )}
          </DetailSection>
        )}

        {isTransferAwaitingProcessing(request.status) && (isLoadingPreview || pricePreview) && (
          <DetailSection title={t('roomTransfer.details.pricePreviewTitle')}>
            {isLoadingPreview && !pricePreview ? (
              <LoadingRow />
            ) : (
              pricePreview && (
                <PriceDifferencePreview preview={pricePreview} money={money} audience="admin" />
              )
            )}
          </DetailSection>
        )}

        {isTransferAwaitingProcessing(request.status) &&
          pricePreview?.recipient &&
          pricePreview.refundAmount && (
            <DetailSection title={t('refundRecipient.title')}>
              <RefundRecipientCard recipient={pricePreview.recipient} />
            </DetailSection>
          )}

        {request.priceDifferenceAcknowledged && request.acknowledgedPriceDifference !== null && (
          <p className="soft-success rounded-lg p-3 leading-5">
            {t('roomTransfer.details.priceAcknowledged', {
              amount: money(Math.abs(request.acknowledgedPriceDifference)),
              kind: t(
                request.acknowledgedPriceDifference >= 0
                  ? 'roomTransfer.details.priceAckExtra'
                  : 'roomTransfer.details.priceAckRefund',
              ),
              at: request.priceDifferenceAcknowledgedAt
                ? formatDateTime(request.priceDifferenceAcknowledgedAt)
                : '',
            })}
          </p>
        )}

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
                <FilePreviewLink
                  key={attachment.id}
                  href={attachment.url ?? '#'}
                  fileName={attachment.name}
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
                </FilePreviewLink>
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
            )
              .slice()
              .reverse()
              .map((item) => (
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

        {request.status === 'approved' && request.postTransferCheckInStatus && (
          <DetailSection title={t('roomTransfer.details.postCheckIn')}>
            <span
              className={`${request.postTransferCheckInStatus === 'completed' ? 'soft-success' : 'soft-warning'} status-badge`}
            >
              {t(`roomTransfer.details.postCheckInStatus.${request.postTransferCheckInStatus}`)}
            </span>
          </DetailSection>
        )}

        {request.assetEvaluations.length > 0 && (
          <DetailSection title={t('roomTransfer.details.assetEvaluations')}>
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

        {request.settlementRequired && (
          <DetailSection title={t('roomTransfer.details.settlement')}>
            {request.settlementDueAt && (
              <p className="text-app-muted mb-2">
                {t('roomTransfer.details.settlementDueAt')}:{' '}
                <span className="text-app font-medium">
                  {formatDateTime(request.settlementDueAt)}
                </span>
              </p>
            )}
            {request.settlementBills.length > 0 ? (
              <div className="space-y-2">
                {request.settlementBills.map((bill) => (
                  <div key={bill.id} className="border-app-border rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-app-muted truncate">{bill.title}</p>
                        <p className="text-app text-lg font-semibold">{money(bill.amount)}</p>
                      </div>
                      <span
                        className={`${bill.status === 'paid' ? 'soft-success' : 'soft-warning'} status-badge shrink-0`}
                      >
                        {t(`bills.status.${bill.status}`)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
                {request.priceDifferenceAmount !== null && request.priceDifferenceAmount > 0 && (
                  <Info
                    label={t('roomTransfer.details.priceDifferenceAmount')}
                    value={money(request.priceDifferenceAmount)}
                  />
                )}
                {request.compensationAmount !== null && request.compensationAmount > 0 && (
                  <Info
                    label={t('roomTransfer.details.compensationAmount')}
                    value={money(request.compensationAmount)}
                  />
                )}
              </div>
            )}
          </DetailSection>
        )}

        {request.refundAmount !== null && (
          <DetailSection title={t('roomTransfer.details.refund')}>
            <div className="border-app-border rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-app-muted">{t('roomTransfer.details.refundAmount')}</p>
                  <p className="text-app truncate text-lg font-semibold">
                    {money(request.refundAmount)}
                  </p>
                </div>
                <span
                  className={`${request.refundConfirmed ? 'soft-success' : 'soft-danger'} status-badge shrink-0`}
                >
                  {t(
                    request.refundConfirmed
                      ? 'roomTransfer.details.refundStatusConfirmed'
                      : 'roomTransfer.details.refundStatusPending',
                  )}
                </span>
              </div>
              {request.refundConfirmedAt && (
                <p className="border-app-border text-app-muted mt-2.5 border-t pt-2.5">
                  {request.refundConfirmedBy
                    ? t('roomTransfer.details.refundConfirmedBy', {
                        by: request.refundConfirmedBy,
                        at: formatDateTime(request.refundConfirmedAt),
                      })
                    : `${t('roomTransfer.details.refundConfirmedAtLabel')} ${formatDateTime(request.refundConfirmedAt)}`}
                </p>
              )}
            </div>
            <div className="mt-2.5">
              <RefundRecipientCard recipient={request.refundRecipient} />
            </div>
            {request.refundProofs.length > 0 && (
              <div className="border-app-border mt-2.5 space-y-2 border-t pt-2.5">
                <p className="text-app-muted">{t('roomTransfer.details.refundProofs')}</p>
                {request.refundProofs.map((proof) => (
                  <FilePreviewLink
                    key={proof.id}
                    href={proof.url ?? '#'}
                    fileName={proof.name}
                    className="border-app-border interactive-muted flex min-w-0 items-center gap-2 rounded-lg border p-2"
                  >
                    <span className={proof.kind === 'document' ? 'soft-danger' : 'soft-primary'}>
                      <span className="grid h-8 w-8 place-items-center rounded-lg">
                        {proof.kind === 'document' ? <FileText size={16} /> : <Image size={16} />}
                      </span>
                    </span>
                    <span className="text-app min-w-0 flex-1 truncate font-medium">
                      {proof.name}
                    </span>
                    <Download className="text-primary shrink-0" size={15} />
                  </FilePreviewLink>
                ))}
              </div>
            )}
            {!request.refundConfirmed && (
              <p className="soft-danger mt-2 rounded-lg p-2.5 leading-5">
                {t('roomTransfer.details.refundNotice')}
              </p>
            )}
          </DetailSection>
        )}

        {request.status === 'expired' && (
          <div className="soft-danger flex items-start gap-2 rounded-lg p-3">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p>{t('roomTransfer.details.expiredNotice')}</p>
          </div>
        )}

        {request.forcedCompletionNote && (
          <div className="soft-accent flex items-start gap-2 rounded-lg p-3">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{t('roomTransfer.details.forcedCompletion')}</p>
              <p className="mt-0.5">{request.forcedCompletionNote}</p>
            </div>
          </div>
        )}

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
      <div className="border-app-border shrink-0 grid grid-cols-2 gap-3 border-t p-4">
        <PermissionGate permission={PERMISSIONS.ROOM_TRANSFER_PROCESS}>
          {request.status === 'awaiting_settlement' || request.status === 'expired' ? (
            (() => {
              const canMarkRefunded =
                request.status === 'awaiting_settlement' &&
                request.refundAmount !== null &&
                !request.refundConfirmed
              return (
                <>
                  {canMarkRefunded && (
                    <Button variant="secondary" className="col-span-2" onClick={onMarkRefunded}>
                      {t('roomTransfer.actions.markRefunded')}
                    </Button>
                  )}
                </>
              )
            })()
          ) : (
            <>
              <Button
                variant="danger"
                onClick={onReject}
                disabled={isProcessing || !isTransferAwaitingProcessing(request.status)}
              >
                {t('roomTransfer.actions.reject')}
              </Button>
              {/* Luồng: tiếp nhận & hẹn kiểm tra → kiểm tra tài sản phòng cũ → phê duyệt */}
              {request.status === 'pending' ? (
                <Button onClick={onAccept} disabled={isProcessing}>
                  {t('roomTransfer.actions.accept')}
                </Button>
              ) : request.status === 'inspection_scheduled' ? (
                <Button onClick={onInspect} disabled={isProcessing}>
                  {t('roomTransfer.actions.inspect')}
                </Button>
              ) : (
                <Button
                  onClick={onApprove}
                  disabled={isProcessing || isLoadingPreview || request.status !== 'inspected'}
                >
                  {t('roomTransfer.actions.approve')}
                </Button>
              )}
            </>
          )}
        </PermissionGate>
      </div>
    </aside>
  )
}

function LoadingRow() {
  return (
    <div className="flex justify-center py-6">
      <span className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
    </div>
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
  const { t } = useTranslation()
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
        {t('common.bedValue', { code: location.bed })} · {location.building}
      </p>
    </div>
  )
}
