/*eslint-disable */
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Image,
  ImagePlus,
  Minus,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  AttachmentRecord,
  BuildingRecord,
  CostResponsibility,
  RoomTransferRequest,
} from '../../../common/types'
import type { AssetRecord } from '../../../common/types/asset.type'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { buildingApi } from '../../buildings/api/building.api'
import {
  roomTransferRequestApi,
  type RoomTransferApproveAssetEvaluation,
  type RoomTransferPricePreview,
} from '../api/room-transfer-request.api'
import { RoomTransferRequestsTable } from '../components/RoomTransferRequestsTable'
import { STATUS_CLASS } from '../constants'
import { useRoomTransferRequestsAdmin } from '../hooks/useRoomTransferRequestsAdmin'

const STATUS_VALUES = ['pending', 'awaiting_settlement', 'approved', 'rejected', 'expired'] as const

type AssetEvaluationDraft = {
  status: 'ok' | 'issue'
  issueType: string
  note: string
  costAmount: string
  costResponsibility: CostResponsibility
  evidence: AttachmentRecord[]
}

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
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [checklist, setChecklist] = useState<AssetRecord[]>([])
  const [isLoadingChecklist, setIsLoadingChecklist] = useState(false)
  const [forceCompleteOpen, setForceCompleteOpen] = useState(false)
  const [forceReason, setForceReason] = useState('')
  const [markRefundedOpen, setMarkRefundedOpen] = useState(false)
  const [refundNote, setRefundNote] = useState('')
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

  useEffect(() => {
    if (!selected || selected.status !== 'pending') {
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

  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setCurrentBuilding('all')
    setDesiredBuilding('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const handleReject = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomTransferRequestApi.reject(selected.id, note)
      setNote('')
      await reload()
      notify(t('roomTransfer.messages.rejected'), 'warning')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const openApproveModal = async () => {
    if (!selected) return
    setApproveModalOpen(true)
    setIsLoadingChecklist(true)
    try {
      setChecklist(await roomTransferRequestApi.getAssetChecklist(selected.id))
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      setApproveModalOpen(false)
    } finally {
      setIsLoadingChecklist(false)
    }
  }

  const submitApprove = async (
    evaluations: RoomTransferApproveAssetEvaluation[],
    refunded: boolean,
  ) => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomTransferRequestApi.approve(selected.id, note, evaluations, refunded)
      setNote('')
      setApproveModalOpen(false)
      await reload()
      notify(t('roomTransfer.messages.approved'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleForceComplete = async () => {
    if (!selected || !forceReason.trim()) return
    setIsProcessing(true)
    try {
      await roomTransferRequestApi.forceComplete(selected.id, forceReason)
      setForceCompleteOpen(false)
      setForceReason('')
      await reload()
      notify(t('roomTransfer.messages.forceCompleted'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleMarkRefunded = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await roomTransferRequestApi.markRefunded(selected.id, refundNote)
      setMarkRefundedOpen(false)
      setRefundNote('')
      await reload()
      notify(t('roomTransfer.messages.refunded'), 'success')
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
                  ...STATUS_VALUES.map((value) => ({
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
          money={money}
          isProcessing={isProcessing}
          pricePreview={pricePreview}
          isLoadingPreview={isLoadingPreview}
          onNoteChange={setNote}
          onApprove={() => void openApproveModal()}
          onReject={() => void handleReject()}
          onForceComplete={() => setForceCompleteOpen(true)}
          onMarkRefunded={() => setMarkRefundedOpen(true)}
          onDownload={() => notify(t('roomTransfer.messages.downloaded'), 'success')}
        />
      </div>

      {approveModalOpen && selected && (
        <ApproveAssetChecklistModal
          checklist={checklist}
          isLoading={isLoadingChecklist}
          isSubmitting={isProcessing}
          pricePreview={pricePreview}
          money={money}
          onClose={() => setApproveModalOpen(false)}
          onSubmit={(evaluations, refunded) => void submitApprove(evaluations, refunded)}
        />
      )}

      {forceCompleteOpen && selected && (
        <ForceCompleteModal
          reason={forceReason}
          isSubmitting={isProcessing}
          onReasonChange={setForceReason}
          onClose={() => setForceCompleteOpen(false)}
          onSubmit={() => void handleForceComplete()}
        />
      )}

      {markRefundedOpen && selected && (
        <MarkRefundedModal
          note={refundNote}
          isSubmitting={isProcessing}
          onNoteChange={setRefundNote}
          onClose={() => setMarkRefundedOpen(false)}
          onSubmit={() => void handleMarkRefunded()}
        />
      )}
    </div>
  )
}

function RequestDetails({
  request,
  note,
  locale,
  money,
  isProcessing,
  pricePreview,
  isLoadingPreview,
  onNoteChange,
  onApprove,
  onReject,
  onForceComplete,
  onMarkRefunded,
  onDownload,
}: {
  request: RoomTransferRequest | null
  note: string
  locale: string
  money: (value: number) => string
  isProcessing: boolean
  pricePreview: RoomTransferPricePreview | null
  isLoadingPreview: boolean
  onNoteChange: (value: string) => void
  onApprove: () => void
  onReject: () => void
  onForceComplete: () => void
  onMarkRefunded: () => void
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

        {request.status === 'pending' && (isLoadingPreview || pricePreview) && (
          <DetailSection title={t('roomTransfer.details.pricePreviewTitle')}>
            {isLoadingPreview && !pricePreview ? (
              <LoadingRow />
            ) : (
              pricePreview && <PricePreviewNotice preview={pricePreview} money={money} />
            )}
          </DetailSection>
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
                  {evaluation.note && (
                    <p className="text-app-muted mt-1.5">{evaluation.note}</p>
                  )}
                  {evaluation.costAmount !== null && evaluation.costAmount > 0 && (
                    <p className="text-app mt-1.5 font-semibold">
                      {money(evaluation.costAmount)}
                      {evaluation.costResponsibility && (
                        <span className="text-app-muted ml-1 font-normal">
                          ({t(`supportMaintenance.costResponsibility.${evaluation.costResponsibility}`)})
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
                  {t('roomTransfer.details.refundConfirmedAtLabel')}{' '}
                  {formatDateTime(request.refundConfirmedAt)}
                </p>
              )}
            </div>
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
                    <Button variant="secondary" onClick={onMarkRefunded}>
                      {t('roomTransfer.actions.markRefunded')}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    className={canMarkRefunded ? '' : 'col-span-2'}
                    onClick={onForceComplete}
                  >
                    {t('roomTransfer.actions.forceComplete')}
                  </Button>
                </>
              )
            })()
          ) : (
            <>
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
            </>
          )}
        </PermissionGate>
      </div>
    </aside>
  )
}

function ApproveAssetChecklistModal({
  checklist,
  isLoading,
  isSubmitting,
  pricePreview,
  money,
  onClose,
  onSubmit,
}: {
  checklist: AssetRecord[]
  isLoading: boolean
  isSubmitting: boolean
  pricePreview: RoomTransferPricePreview | null
  money: (value: number) => string
  onClose: () => void
  onSubmit: (evaluations: RoomTransferApproveAssetEvaluation[], refunded: boolean) => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [drafts, setDrafts] = useState<Record<string, AssetEvaluationDraft>>({})
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [refunded, setRefunded] = useState(false)

  const getDraft = (assetId: string): AssetEvaluationDraft =>
    drafts[assetId] ?? {
      status: 'ok',
      issueType: 'damaged',
      note: '',
      costAmount: '',
      costResponsibility: 'none',
      evidence: [],
    }

  const updateDraft = (assetId: string, patch: Partial<AssetEvaluationDraft>) => {
    setDrafts((current) => ({ ...current, [assetId]: { ...getDraft(assetId), ...patch } }))
  }

  const handleEvidenceFiles = async (assetId: string, files: File[]) => {
    if (!files.length) return
    setUploadingId(assetId)
    try {
      const uploaded = await attachmentApi.uploadAll(files)
      const current = getDraft(assetId)
      updateDraft(assetId, { evidence: [...current.evidence, ...uploaded] })
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setUploadingId(null)
    }
  }

  const handleSubmit = () => {
    const evaluations: RoomTransferApproveAssetEvaluation[] = Object.entries(drafts)
      .filter(([, draft]) => draft.status === 'issue')
      .map(([assetId, draft]) => ({
        assetId,
        status: 'issue',
        issueType: draft.issueType,
        note: draft.note || undefined,
        evidenceAttachmentIds: draft.evidence.map((item) => item.id),
        costAmount: draft.costAmount ? Number(draft.costAmount) : undefined,
        costResponsibility: draft.costAmount ? draft.costResponsibility : 'none',
      }))
    onSubmit(evaluations, refunded)
  }

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">
            {t('roomTransfer.approveModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          <p className="text-app-muted">{t('roomTransfer.approveModal.hint')}</p>
          {pricePreview && <PricePreviewNotice preview={pricePreview} money={money} />}
          {pricePreview && pricePreview.refundAmount !== null && pricePreview.refundAmount > 0 && (
            <label className="border-app-border bg-surface-muted text-app flex items-start gap-2 rounded-lg border p-3">
              <input
                type="checkbox"
                checked={refunded}
                onChange={(event) => setRefunded(event.target.checked)}
                className="accent-primary mt-0.5"
              />
              <span>{t('roomTransfer.approveModal.refundedLabel')}</span>
            </label>
          )}
          {isLoading && <LoadingRow />}
          {!isLoading && checklist.length === 0 && (
            <p className="text-app-muted py-6 text-center">
              {t('roomTransfer.approveModal.noAssets')}
            </p>
          )}
          {!isLoading &&
            checklist.map((asset) => {
              const draft = getDraft(asset.id)
              return (
                <div key={asset.id} className="border-app-border rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <strong className="text-app">{asset.name}</strong>
                      <p className="text-app-muted">{asset.code}</p>
                    </div>
                    <div className="flex shrink-0 gap-3">
                      {(['ok', 'issue'] as const).map((value) => (
                        <label key={value} className="text-app flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={draft.status === value}
                            onChange={() => updateDraft(asset.id, { status: value })}
                            className="accent-primary"
                          />
                          {t(`roomTransfer.assetStatus.${value}`)}
                        </label>
                      ))}
                    </div>
                  </div>
                  {draft.status === 'issue' && (
                    <div className="mt-3 space-y-2.5">
                      <Dropdown
                        value={draft.issueType}
                        onChange={(value) => updateDraft(asset.id, { issueType: value })}
                        options={['damaged', 'missing', 'notWorking', 'abnormal'].map((value) => ({
                          value,
                          label: t(`checkIn.issueTypes.${value}`),
                        }))}
                      />
                      <textarea
                        value={draft.note}
                        onChange={(event) => updateDraft(asset.id, { note: event.target.value })}
                        placeholder={t('roomTransfer.approveModal.notePlaceholder')}
                        rows={2}
                        className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-2.5"
                      />
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="number"
                          min={0}
                          value={draft.costAmount}
                          onChange={(event) =>
                            updateDraft(asset.id, { costAmount: event.target.value })
                          }
                          placeholder={t('roomTransfer.approveModal.costAmount')}
                          className="border-app-border bg-surface-muted text-app focus-token w-40 rounded-lg border p-2"
                        />
                        {(['none', 'student', 'dormitory'] as const).map((value) => (
                          <label key={value} className="text-app flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={draft.costResponsibility === value}
                              onChange={() => updateDraft(asset.id, { costResponsibility: value })}
                              className="accent-primary"
                            />
                            {t(`supportMaintenance.costResponsibility.${value}`)}
                          </label>
                        ))}
                      </div>
                      <label className="border-primary text-primary flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-2 font-semibold">
                        <ImagePlus size={15} />
                        {uploadingId === asset.id
                          ? t('common.loading', { defaultValue: 'Đang tải...' })
                          : t('checkIn.uploadEvidence')}
                        <input
                          type="file"
                          accept="image/png,image/jpeg"
                          multiple
                          disabled={uploadingId === asset.id}
                          className="hidden"
                          onChange={(event) => {
                            void handleEvidenceFiles(asset.id, Array.from(event.target.files ?? []))
                            event.target.value = ''
                          }}
                        />
                      </label>
                      {draft.evidence.length > 0 && (
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                          {draft.evidence.map((item) => (
                            <img
                              key={item.id}
                              src={item.url}
                              alt={item.name}
                              className="aspect-square rounded-lg object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
        </div>
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || isLoading}>
            {t('roomTransfer.actions.approve')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function ForceCompleteModal({
  reason,
  isSubmitting,
  onReasonChange,
  onClose,
  onSubmit,
}: {
  reason: string
  isSubmitting: boolean
  onReasonChange: (value: string) => void
  onClose: () => void
  onSubmit: () => void
}) {
  const { t } = useTranslation()
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface w-full max-w-md rounded-xl border p-5 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
            <CheckCircle2 size={18} />
          </span>
          <h2 className="text-app text-[16px] font-semibold">
            {t('roomTransfer.forceCompleteModal.title')}
          </h2>
        </div>
        <p className="text-app-muted mt-2">{t('roomTransfer.forceCompleteModal.hint')}</p>
        <textarea
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          placeholder={t('roomTransfer.forceCompleteModal.reasonPlaceholder')}
          rows={3}
          className="border-app-border bg-surface-muted text-app focus-token mt-3 w-full resize-none rounded-lg border p-3"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={isSubmitting || !reason.trim()}>
            {t('roomTransfer.actions.forceComplete')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function MarkRefundedModal({
  note,
  isSubmitting,
  onNoteChange,
  onClose,
  onSubmit,
}: {
  note: string
  isSubmitting: boolean
  onNoteChange: (value: string) => void
  onClose: () => void
  onSubmit: () => void
}) {
  const { t } = useTranslation()
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface w-full max-w-md rounded-xl border p-5 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
            <CheckCircle2 size={18} />
          </span>
          <h2 className="text-app text-[16px] font-semibold">
            {t('roomTransfer.markRefundedModal.title')}
          </h2>
        </div>
        <p className="text-app-muted mt-2">{t('roomTransfer.markRefundedModal.hint')}</p>
        <textarea
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder={t('roomTransfer.markRefundedModal.notePlaceholder')}
          rows={3}
          className="border-app-border bg-surface-muted text-app focus-token mt-3 w-full resize-none rounded-lg border p-3"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={isSubmitting}>
            {t('roomTransfer.actions.markRefunded')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function PricePreviewNotice({
  preview,
  money,
}: {
  preview: RoomTransferPricePreview
  money: (value: number) => string
}) {
  const { t } = useTranslation()
  const hasExtra = preview.priceDifferenceAmount !== null && preview.priceDifferenceAmount > 0
  const hasRefund = preview.refundAmount !== null && preview.refundAmount > 0
  const tone = hasExtra ? 'soft-warning' : hasRefund ? 'soft-accent' : 'bg-surface-muted text-app-muted'
  const Icon = hasExtra ? TrendingUp : hasRefund ? TrendingDown : Minus

  return (
    <div className={`${tone} rounded-lg p-3`}>
      <div className="flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0" />
        <p className="font-semibold">
          {hasExtra
            ? `${t('roomTransfer.details.pricePreviewExtra')} ${money(preview.priceDifferenceAmount!)}`
            : hasRefund
              ? `${t('roomTransfer.details.pricePreviewRefund')} ${money(preview.refundAmount!)}`
              : t('roomTransfer.details.pricePreviewNone')}
        </p>
      </div>
    </div>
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
