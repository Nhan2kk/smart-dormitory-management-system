import {
  Building2,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  Filter,
  RotateCcw,
  Search,
  Wrench,
  X,
  Zap,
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
  BillStatus,
  BuildingRecord,
  CostResponsibility,
  RoomTransferAttachment,
  SupportMaintenancePriority,
  SupportMaintenanceRequest,
  SupportMaintenanceStatus,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { supportMaintenanceRequestApi } from '../api/support-maintenance-request.api'
import { useSupportMaintenanceRequestsAdmin } from '../hooks/useSupportMaintenanceRequestsAdmin'

const STATUS_CLASS: Record<SupportMaintenanceStatus, string> = {
  pending: 'soft-warning',
  received: 'soft-primary',
  repaired: 'soft-accent',
  completed: 'soft-success',
  reopened: 'soft-secondary',
  rejected: 'soft-danger',
}
const STATUS_VALUES: SupportMaintenanceStatus[] = [
  'pending',
  'received',
  'repaired',
  'completed',
  'reopened',
  'rejected',
]
const PRIORITY_CLASS: Record<SupportMaintenancePriority, string> = {
  high: 'soft-danger',
  medium: 'soft-warning',
  low: 'soft-primary',
}
const BILL_STATUS_CLASS: Record<BillStatus, string> = {
  pending: 'soft-warning',
  paid: 'soft-success',
  failed: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
}

export function SupportMaintenanceRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [issueType, setIssueType] = useState('all')
  const [priority, setPriority] = useState('all')
  const [building, setBuilding] = useState('all')
  const [showAdvanced, setShowAdvanced] = useState(true)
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

  const { items, totalElements, totals, isLoading, error, reload } =
    useSupportMaintenanceRequestsAdmin({
      page: page - 1,
      size: pageSize,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
      issueType: issueType === 'all' ? undefined : issueType,
      priority: priority === 'all' ? undefined : priority,
      buildingId: building === 'all' ? undefined : building,
    })

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  const selected = items.find((item) => item.id === selectedId) ?? null

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setIssueType('all')
    setPriority('all')
    setBuilding('all')
    setPage(1)
  }
  const [costAmount, setCostAmount] = useState('')
  const [costResponsibility, setCostResponsibility] = useState<CostResponsibility>('none')

  const handleReceive = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await supportMaintenanceRequestApi.receive(selected.id, note)
      setNote('')
      await reload()
      notify(t('supportMaintenance.messages.received'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      await supportMaintenanceRequestApi.reject(selected.id, note)
      setNote('')
      await reload()
      notify(t('supportMaintenance.messages.rejected'), 'warning')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRepair = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      // A request may only ever raise one bill — once selected.bill exists, never send cost
      // info again on a later repair round, even if stale form state says otherwise.
      const canSubmitCost = !selected.bill
      const amount = Number(costAmount)
      await supportMaintenanceRequestApi.repair(selected.id, {
        note: note || undefined,
        costAmount: canSubmitCost && costAmount && amount > 0 ? amount : undefined,
        costResponsibility: canSubmitCost && costAmount && amount > 0 ? costResponsibility : 'none',
      })
      setNote('')
      setCostAmount('')
      setCostResponsibility('none')
      await reload()
      notify(t('supportMaintenance.messages.repaired'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsProcessing(false)
    }
  }
  const buildingOptions = [
    { value: 'all', label: t('supportMaintenance.filters.allBuildings') },
    ...buildings.map((item) => ({ value: item.id, label: item.name })),
  ]
  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('supportMaintenance.title')}</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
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
                  placeholder={t('supportMaintenance.filters.search')}
                  className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowAdvanced((value) => !value)}
                className="border-app-border text-app-muted interactive-muted flex shrink-0 items-center gap-2 rounded-lg border px-3 font-semibold"
              >
                <Filter size={15} />
                <span className="hidden sm:inline">{t('supportMaintenance.filters.advanced')}</span>
              </button>
            </div>
            {showAdvanced && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                <Dropdown
                  value={status}
                  onChange={(value) => {
                    setStatus(value)
                    setPage(1)
                  }}
                  options={[
                    {
                      value: 'all',
                      label: `${t('supportMaintenance.filters.allStatuses')} (${totals.total})`,
                    },
                    ...STATUS_VALUES.map((value) => ({
                      value,
                      label: `${t(`supportMaintenance.status.${value}`)} (${totals[value]})`,
                    })),
                  ]}
                />
                <FilterDropdown
                  value={issueType}
                  setValue={setIssueType}
                  setPage={setPage}
                  options={['electrical', 'plumbing', 'internet', 'doorLock', 'appliance', 'other']}
                  namespace="issueType"
                  allLabel={t('supportMaintenance.filters.allIssueTypes')}
                />
                <FilterDropdown
                  value={priority}
                  setValue={setPriority}
                  setPage={setPage}
                  options={['high', 'medium', 'low']}
                  namespace="priority"
                  allLabel={t('supportMaintenance.filters.allPriorities')}
                />
                <Dropdown
                  value={building}
                  onChange={(value) => {
                    setBuilding(value)
                    setPage(1)
                  }}
                  options={buildingOptions}
                />
                <button
                  type="button"
                  onClick={resetFilters}
                  className="border-app-border text-app-muted interactive-muted flex items-center justify-center gap-2 rounded-lg border px-3 font-semibold"
                >
                  <RotateCcw size={15} /> {t('supportMaintenance.filters.reset')}
                </button>
              </div>
            )}
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[1280px] border-collapse text-left whitespace-nowrap">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  {[
                    'index',
                    'requestId',
                    'title',
                    'issueType',
                    'location',
                    'sender',
                    'submittedAt',
                    'priority',
                    'status',
                    'paymentStatus',
                  ].map((key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`supportMaintenance.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={10} className="p-0">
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
                      <td data-column="index" className="text-app-muted px-3 py-2.5">
                        {(page - 1) * pageSize + index + 1}
                      </td>
                      <td className="text-app px-3 py-2.5 font-semibold">{request.id}</td>
                      <td className="text-app max-w-36 px-3 py-2.5 font-medium">{request.title}</td>
                      <td className="text-app-muted px-3 py-2.5">
                        {t(`supportMaintenance.issueType.${request.issueType}`)}
                      </td>
                      <td className="text-app px-3 py-2.5">
                        {request.building} · {request.room}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-app font-medium">{request.studentName}</p>
                        <p className="text-app-muted">{request.studentCode}</p>
                      </td>
                      <td className="text-app px-3 py-2.5">{formatDate(request.submittedAt)}</td>
                      <td data-column="priority" className="px-3 py-2.5">
                        <span className={`${PRIORITY_CLASS[request.priority]} status-badge`}>
                          {t(`supportMaintenance.priority.${request.priority}`)}
                        </span>
                      </td>
                      <td data-column="status" className="px-3 py-2.5">
                        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
                          {t(`supportMaintenance.status.${request.status}`)}
                        </span>
                      </td>
                      <td data-column="paymentStatus" className="px-3 py-2.5">
                        {request.bill ? (
                          <span
                            className={`${BILL_STATUS_CLASS[request.bill.status]} status-badge`}
                          >
                            {t(`bills.status.${request.bill.status}`)}
                          </span>
                        ) : (
                          <span className="text-app-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                {!isLoading && items.length === 0 && (
                  <tr>
                    <td colSpan={10} className="text-app-muted py-12 text-center">
                      {t('supportMaintenance.table.noResults')}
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
      </div>

      {selected && (
        <RequestDetails
          request={selected}
          locale={locale}
          note={note}
          costAmount={costAmount}
          costResponsibility={costResponsibility}
          isProcessing={isProcessing}
          onNoteChange={setNote}
          onCostAmountChange={setCostAmount}
          onCostResponsibilityChange={setCostResponsibility}
          onClose={() => setSelectedId('')}
          onReceive={() => void handleReceive()}
          onReject={() => void handleReject()}
          onRepair={() => void handleRepair()}
        />
      )}
    </div>
  )
}

function FilterDropdown({
  value,
  setValue,
  setPage,
  options,
  namespace,
  allLabel,
}: {
  value: string
  setValue: (value: string) => void
  setPage: (value: number) => void
  options: string[]
  namespace: string
  allLabel: string
}) {
  const { t } = useTranslation()
  return (
    <Dropdown
      value={value}
      onChange={(next) => {
        setValue(next)
        setPage(1)
      }}
      options={[
        { value: 'all', label: allLabel },
        ...options.map((option) => ({
          value: option,
          label: t(`supportMaintenance.${namespace}.${option}`),
        })),
      ]}
    />
  )
}

function RequestDetails({
  request,
  locale,
  note,
  costAmount,
  costResponsibility,
  isProcessing,
  onNoteChange,
  onCostAmountChange,
  onCostResponsibilityChange,
  onClose,
  onReceive,
  onReject,
  onRepair,
}: {
  request: SupportMaintenanceRequest
  locale: string
  note: string
  costAmount: string
  costResponsibility: CostResponsibility
  isProcessing: boolean
  onNoteChange: (value: string) => void
  onCostAmountChange: (value: string) => void
  onCostResponsibilityChange: (value: CostResponsibility) => void
  onClose: () => void
  onReceive: () => void
  onReject: () => void
  onRepair: () => void
}) {
  const { t } = useTranslation()
  const [expandedFeedback, setExpandedFeedback] = useState<Set<number>>(new Set())
  const toggleFeedback = (index: number) => {
    setExpandedFeedback((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }
  // Requests reopened before studentFeedbackHistory existed have no history rows — fall back to
  // the legacy "latest" snapshot fields so their feedback still shows up.
  const feedbackEntries: {
    result: 'done' | 'not_done' | null
    note: string | null
    attachments: RoomTransferAttachment[]
    occurredAt: string
  }[] =
    request.studentFeedbackHistory.length > 0
      ? request.studentFeedbackHistory
      : request.studentFeedbackNote || request.studentFeedbackAttachments.length > 0
        ? [
            {
              result: null,
              note: request.studentFeedbackNote,
              attachments: request.studentFeedbackAttachments,
              occurredAt: request.studentFeedbackAt ?? request.submittedAt,
            },
          ]
        : []
  const submittedAt = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(request.submittedAt))
  const canReceiveOrReject = request.status === 'pending'
  const canRepair = request.status === 'received' || request.status === 'reopened'
  // costAmount/costResponsibility only reflect the latest repair round and can go back to
  // null/none after a cost-free re-repair, even though the bill from an earlier round still
  // exists — the bill itself is the source of truth for what was actually charged.
  const displayCostAmount = request.bill ? request.bill.amount : request.costAmount
  const displayCostResponsibility = request.bill ? 'student' : request.costResponsibility
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-maintenance-detail-title"
        className="border-app-border bg-surface flex w-full max-w-4xl max-h-[90vh] flex-col overflow-hidden rounded-xl border shadow-2xl"
      >
        <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <h2
              id="support-maintenance-detail-title"
              className="text-app text-[16px] font-semibold"
            >
              {t('supportMaintenance.details.title')}
            </h2>
            <span className={`${STATUS_CLASS[request.status]} status-badge whitespace-nowrap`}>
              {t(`supportMaintenance.status.${request.status}`)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1.5"
          >
            <X size={18} />
          </button>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-4">
          <div className="flex items-center justify-between gap-3 pb-4">
            <strong className="text-app text-sm">{request.id}</strong>
            <span className="text-app-muted flex items-center gap-1">
              <Clock3 size={14} /> {submittedAt}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-[1fr_260px]">
            <div className="min-w-0 space-y-4">
              <DetailSection title={t('supportMaintenance.details.studentInfo')}>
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
                  <Info label={t('supportMaintenance.details.faculty')} value={request.faculty} />
                  <Info
                    label={t('supportMaintenance.details.className')}
                    value={request.className}
                  />
                  <Info label={t('supportMaintenance.details.phone')} value={request.phone} />
                  <Info label={t('supportMaintenance.details.email')} value={request.email} />
                </dl>
              </DetailSection>
              <DetailSection title={t('supportMaintenance.details.requestInfo')}>
                <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
                  <InfoRow label={t('supportMaintenance.details.subject')} value={request.title} />
                  <InfoRow
                    label={t('supportMaintenance.details.issueType')}
                    value={t(`supportMaintenance.issueType.${request.issueType}`)}
                    icon={
                      request.issueType === 'electrical' ? <Zap size={15} /> : <Wrench size={15} />
                    }
                  />
                  <InfoRow
                    label={t('supportMaintenance.details.location')}
                    value={`${request.building} · ${request.room}`}
                    icon={<Building2 size={15} />}
                  />
                  <InfoRow
                    label={t('supportMaintenance.details.description')}
                    value={request.description}
                  />
                  <InfoRow
                    label={t('supportMaintenance.details.priority')}
                    value={t(`supportMaintenance.priority.${request.priority}`)}
                  />
                </div>
              </DetailSection>
              <DetailSection
                title={`${t('supportMaintenance.details.attachments')} (${request.attachments.length})`}
              >
                <AttachmentGallery
                  attachments={request.attachments}
                  emptyLabel={t('supportMaintenance.details.noAttachments')}
                />
              </DetailSection>
              {(request.costAmount !== null ||
                request.status === 'repaired' ||
                request.status === 'completed') && (
                <DetailSection title={t('supportMaintenance.details.costInfo')}>
                  <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
                    <InfoRow
                      label={t('supportMaintenance.details.costAmount')}
                      value={
                        displayCostAmount
                          ? `${new Intl.NumberFormat(locale).format(displayCostAmount)} đ`
                          : t('supportMaintenance.details.noCost')
                      }
                    />
                    {displayCostResponsibility && (
                      <InfoRow
                        label={t('supportMaintenance.details.costResponsibility')}
                        value={t(
                          `supportMaintenance.costResponsibility.${displayCostResponsibility}`,
                        )}
                      />
                    )}
                    {request.billId && (
                      <InfoRow
                        label={t('supportMaintenance.details.billId')}
                        value={request.billId}
                      />
                    )}
                    {request.bill && (
                      <div className="flex items-center justify-between gap-3 p-3">
                        <span className="text-app-muted">
                          {t('supportMaintenance.details.billStatus')}
                        </span>
                        <span className={`${BILL_STATUS_CLASS[request.bill.status]} status-badge`}>
                          {t(`bills.status.${request.bill.status}`)}
                        </span>
                      </div>
                    )}
                  </div>
                </DetailSection>
              )}
              {(feedbackEntries.length > 0 || request.reopenCount > 0) && (
                <DetailSection title={t('supportMaintenance.details.studentFeedback')}>
                  <div className="space-y-2">
                    <p className="text-app-muted">
                      {t('supportMaintenance.details.reopenCount', { count: request.reopenCount })}
                    </p>
                    {feedbackEntries.map((item, index) => {
                      const isExpanded = expandedFeedback.has(index)
                      return (
                        <div
                          key={`${item.occurredAt}-${index}`}
                          className="border-app-border bg-surface-muted overflow-hidden rounded-lg border"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFeedback(index)}
                            aria-expanded={isExpanded}
                            className="flex w-full items-center justify-between gap-3 p-3 text-left"
                          >
                            <span className="flex items-center gap-3">
                              {item.result ? (
                                <span
                                  className={`status-badge ${item.result === 'done' ? 'soft-success' : 'soft-warning'}`}
                                >
                                  {t(
                                    item.result === 'done'
                                      ? 'studentRequests.detail.done'
                                      : 'studentRequests.detail.notDone',
                                  )}
                                </span>
                              ) : (
                                <span className="status-badge soft-secondary">
                                  {t('supportMaintenance.details.feedbackGeneric')}
                                </span>
                              )}
                              <span className="text-app-muted">
                                {new Intl.DateTimeFormat(locale, {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }).format(new Date(item.occurredAt))}
                              </span>
                            </span>
                            <ChevronDown
                              size={16}
                              className={`text-app-muted shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                          {isExpanded && (
                            <div className="border-app-border space-y-3 border-t p-3">
                              {item.note && (
                                <div>
                                  <p className="text-app-muted mb-1 text-[12px] font-semibold">
                                    {t('supportMaintenance.details.feedbackReason')}
                                  </p>
                                  <p className="text-app">{item.note}</p>
                                </div>
                              )}
                              {item.attachments.length > 0 && (
                                <div>
                                  <p className="text-app-muted mb-1 text-[12px] font-semibold">
                                    {t('supportMaintenance.details.feedbackImages')}
                                  </p>
                                  <AttachmentGallery
                                    attachments={item.attachments}
                                    emptyLabel={t('supportMaintenance.details.noAttachments')}
                                  />
                                </div>
                              )}
                              {!item.note && item.attachments.length === 0 && (
                                <p className="text-app-muted">
                                  {t('supportMaintenance.details.noFeedbackDetail')}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </DetailSection>
              )}
              {canReceiveOrReject && (
                <DetailSection title={t('supportMaintenance.details.processingNote')}>
                  <textarea
                    value={note}
                    onChange={(event) => onNoteChange(event.target.value)}
                    placeholder={t('supportMaintenance.details.notePlaceholder')}
                    rows={3}
                    className="border-app-border bg-surface text-app focus-token w-full resize-none rounded-lg border p-3"
                  />
                </DetailSection>
              )}
              {canRepair && (
                <DetailSection title={t('supportMaintenance.details.repairForm')}>
                  <div className="space-y-3">
                    <textarea
                      value={note}
                      onChange={(event) => onNoteChange(event.target.value)}
                      placeholder={t('supportMaintenance.details.notePlaceholder')}
                      rows={2}
                      className="border-app-border bg-surface text-app focus-token w-full resize-none rounded-lg border p-3"
                    />
                    {request.bill ? (
                      <p className="text-app-muted bg-surface-muted rounded-lg p-3">
                        {t('supportMaintenance.details.billAlreadyExists')}
                      </p>
                    ) : (
                      <>
                        <label className="block">
                          <span className="text-app-muted mb-1 block">
                            {t('supportMaintenance.details.costAmount')}
                          </span>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={
                                costAmount
                                  ? new Intl.NumberFormat(locale).format(Number(costAmount))
                                  : ''
                              }
                              onChange={(event) =>
                                onCostAmountChange(event.target.value.replace(/\D/g, ''))
                              }
                              placeholder="0"
                              className="border-app-border bg-surface text-app focus-token w-full rounded-lg border p-2.5 pr-9"
                            />
                            <span className="text-app-muted pointer-events-none absolute inset-y-0 right-3 flex items-center">
                              đ
                            </span>
                          </div>
                        </label>
                        <fieldset>
                          <legend className="text-app-muted mb-1 block">
                            {t('supportMaintenance.details.costResponsibility')}
                          </legend>
                          <div className="flex flex-wrap gap-4">
                            {(['none', 'student', 'dormitory'] as const).map((value) => (
                              <label key={value} className="text-app flex items-center gap-2">
                                <input
                                  type="radio"
                                  checked={costResponsibility === value}
                                  onChange={() => onCostResponsibilityChange(value)}
                                  className="accent-primary"
                                />
                                {t(`supportMaintenance.costResponsibility.${value}`)}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </>
                    )}
                  </div>
                </DetailSection>
              )}
            </div>
            <div className="md:border-app-border min-w-0 md:border-l md:pl-4">
              <DetailSection title={t('supportMaintenance.details.history')}>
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
                        {item.occurredAt && (
                          <p className="text-app-muted">
                            {new Intl.DateTimeFormat(locale, {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            }).format(new Date(item.occurredAt))}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </DetailSection>
            </div>
          </div>
        </div>
        <div className="border-app-border flex shrink-0 justify-end gap-2 border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          {canReceiveOrReject && (
            <PermissionGate permission={PERMISSIONS.MAINTENANCE_PROCESS}>
              <Button variant="danger" onClick={onReject} disabled={isProcessing}>
                {t('supportMaintenance.actions.reject')}
              </Button>
              <Button onClick={onReceive} disabled={isProcessing}>
                {t('supportMaintenance.actions.receive')}
              </Button>
            </PermissionGate>
          )}
          {canRepair && (
            <PermissionGate permission={PERMISSIONS.MAINTENANCE_PROCESS}>
              <Button onClick={onRepair} disabled={isProcessing}>
                {t('supportMaintenance.actions.repair')}
              </Button>
            </PermissionGate>
          )}
        </div>
      </section>
    </div>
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
    <div className="grid grid-cols-[105px_1fr] gap-3 p-3">
      <span className="text-app-muted">{label}</span>
      <span className="text-app flex gap-2 font-medium">
        {icon && <span className="text-primary shrink-0">{icon}</span>}
        {value}
      </span>
    </div>
  )
}
function AttachmentGallery({
  attachments,
  emptyLabel,
}: {
  attachments: RoomTransferAttachment[]
  emptyLabel: string
}) {
  const { t } = useTranslation()
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null)

  if (!attachments.length) return <p className="text-app-muted">{emptyLabel}</p>

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {attachments.map((attachment) =>
          attachment.kind === 'image' && attachment.url ? (
            <button
              key={attachment.id}
              type="button"
              onClick={() => setPreview({ url: attachment.url!, name: attachment.name })}
              className="border-app-border interactive-muted aspect-square overflow-hidden rounded-lg border"
            >
              <img
                src={attachment.url}
                alt={attachment.name}
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <a
              key={attachment.id}
              href={attachment.url ?? '#'}
              target="_blank"
              rel="noreferrer"
              className="border-app-border interactive-muted flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border p-2"
            >
              <FileText className="text-primary" size={20} />
              <span className="text-app w-full truncate text-center text-[11px]">
                {attachment.name}
              </span>
            </a>
          ),
        )}
      </div>
      {preview && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6"
          role="presentation"
          onMouseDown={() => setPreview(null)}
        >
          <img
            src={preview.url}
            alt={preview.name}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={() => setPreview(null)}
            aria-label={t('common.close')}
            className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </>
  )
}
