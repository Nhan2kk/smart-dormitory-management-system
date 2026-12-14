import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { Building2, Check, ChevronDown, Clock3, FileText, Wrench, X, Zap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import { useSearchParams } from 'react-router'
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
  BuildingRecord,
  CostResponsibility,
  RoomTransferAttachment,
  SupportMaintenanceRequest,
  SupportMaintenanceStatus,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { supportMaintenanceRequestApi } from '../api/support-maintenance-request.api'
import { SupportMaintenanceTable } from '../components/SupportMaintenanceTable'
import type { DataTableSort } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { BILL_STATUS_CLASS, STATUS_CLASS } from '../constants'
import { useSupportMaintenanceRequestsAdmin } from '../hooks/useSupportMaintenanceRequestsAdmin'
import { formatDateTime } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'

const STATUS_VALUES: SupportMaintenanceStatus[] = [
  'pending',
  'received',
  'repaired',
  'completed',
  'reopened',
  'rejected',
]

type MaintenanceFilters = { status: string; issueType: string; priority: string; building: string }

const ISSUE_TYPES = [
  'electrical',
  'plumbing',
  'internet',
  'doorLock',
  'appliance',
  'other',
] as const
const PRIORITIES = ['high', 'medium', 'low'] as const

export function SupportMaintenanceRequestsPage() {
  const [searchParams] = useSearchParams()
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [selectedId, setSelectedId] = useState(() => searchParams.get('id') ?? '')
  const [linkedRequest, setLinkedRequest] = useState<SupportMaintenanceRequest | null>(null)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('pending')
  const [issueType, setIssueType] = useState('all')
  const [priority, setPriority] = useState('high')
  const [building, setBuilding] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [note, setNote] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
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

  const { items, totalElements, isLoading, error, reload } = useSupportMaintenanceRequestsAdmin(
    {
      page: page - 1,
      size: pageSize,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
      issueType: issueType === 'all' ? undefined : issueType,
      priority: priority === 'all' ? undefined : priority,
      buildingId: building === 'all' ? undefined : building,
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
    void supportMaintenanceRequestApi
      .getById(id)
      .then(setLinkedRequest)
      .catch(() => setLinkedRequest(null))
  }, [searchParams])

  // Sinh viên vừa gửi/phản hồi (thông báo realtime) → tải lại danh sách và yêu cầu đang mở.
  useNotifyRefresh([ROUTE_PATHS.supportMaintenanceRequests], () => {
    void reload()
    if (linkedRequest) {
      void supportMaintenanceRequestApi
        .getById(linkedRequest.id)
        .then(setLinkedRequest)
        .catch(() => undefined)
    }
  })

  const selected =
    items.find((item) => item.id === selectedId) ??
    (linkedRequest?.id === selectedId ? linkedRequest : null)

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
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('supportMaintenance.title')} actions={['w-28']} />
        <SkeletonTablePanel toolbar columns={8} className="min-h-[560px] flex-1 xl:min-h-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('supportMaintenance.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="support-maintenance.list" disabled={isLoading} />
          <RefreshButton onClick={() => void reload()} loading={isLoading} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <SearchToolbar<MaintenanceFilters>
            hideActiveChips
            className="border-app-border shrink-0 border-b p-3"
            keyword={keyword}
            onSearch={(value) => {
              setKeyword(value)
              setPage(1)
            }}
            placeholder={t('supportMaintenance.filters.search')}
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
            filters={{ status, issueType, priority, building }}
            defaultFilters={{
              status: 'pending',
              issueType: 'all',
              priority: 'high',
              building: 'all',
            }}
            onApply={(next) => {
              setStatus(next.status)
              setIssueType(next.issueType)
              setPriority(next.priority)
              setBuilding(next.building)
              setPage(1)
            }}
            activeChips={[
              ...(status !== 'all'
                ? [{ key: 'status' as const, label: t(`supportMaintenance.status.${status}`) }]
                : []),
              ...(issueType !== 'all'
                ? [
                    {
                      key: 'issueType' as const,
                      label: t(`supportMaintenance.issueType.${issueType}`),
                    },
                  ]
                : []),
              ...(priority !== 'all'
                ? [
                    {
                      key: 'priority' as const,
                      label: t(`supportMaintenance.priority.${priority}`),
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
                      label: t('supportMaintenance.filters.allStatuses'),
                    },
                    ...STATUS_VALUES.map((value) => ({
                      value,
                      label: t(`supportMaintenance.status.${value}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.issueType')}
                  value={draft.issueType}
                  onChange={(value) => setField('issueType', value)}
                  options={[
                    { value: 'all', label: t('supportMaintenance.filters.allIssueTypes') },
                    ...ISSUE_TYPES.map((value) => ({
                      value,
                      label: t(`supportMaintenance.issueType.${value}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.priority')}
                  value={draft.priority}
                  onChange={(value) => setField('priority', value)}
                  options={[
                    { value: 'all', label: t('supportMaintenance.filters.allPriorities') },
                    ...PRIORITIES.map((value) => ({
                      value,
                      label: t(`supportMaintenance.priority.${value}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.building')}
                  value={draft.building}
                  onChange={(value) => setField('building', value)}
                  options={buildingOptions}
                />
              </>
            )}
          />

          <SupportMaintenanceTable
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
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setPage(1)
            }}
          />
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
  const submittedAt = formatDateTime(new Date(request.submittedAt))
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
            {request.source === 'check_in' && (
              <span
                className="status-badge soft-warning whitespace-nowrap"
                title={t('supportMaintenance.details.checkInBadgeTooltip')}
              >
                {t('supportMaintenance.details.checkInBadge')}
              </span>
            )}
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
                                {formatDateTime(new Date(item.occurredAt))}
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
                              className="border-app-border bg-surface text-app focus-token w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 pr-9"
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
                            {(['none', 'student', 'dormitory'] as const).map((value) => {
                              const disabled = value === 'student' && request.source === 'check_in'
                              return (
                                <label
                                  key={value}
                                  className={`text-app flex items-center gap-2 ${disabled ? 'opacity-40' : ''}`}
                                  title={
                                    disabled
                                      ? t('supportMaintenance.details.checkInBadgeTooltip')
                                      : undefined
                                  }
                                >
                                  <input
                                    type="radio"
                                    checked={costResponsibility === value}
                                    disabled={disabled}
                                    onChange={() => onCostResponsibilityChange(value)}
                                    className="accent-primary"
                                  />
                                  {t(`supportMaintenance.costResponsibility.${value}`)}
                                </label>
                              )
                            })}
                          </div>
                        </fieldset>
                        {request.source === 'check_in' && (
                          <p className="text-app-muted text-[12px]">
                            {t('supportMaintenance.details.checkInCostNote')}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </DetailSection>
              )}
            </div>
            <div className="md:border-app-border min-w-0 md:border-l md:pl-4">
              <DetailSection title={t('supportMaintenance.details.history')}>
                <div className="space-y-3">
                  {[...request.history].reverse().map((item) => (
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
                            {formatDateTime(new Date(item.occurredAt))}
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
            <FilePreviewLink
              key={attachment.id}
              href={attachment.url ?? '#'}
              fileName={attachment.name}
              className="border-app-border interactive-muted flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border p-2"
            >
              <FileText className="text-primary" size={20} />
              <span className="text-app w-full truncate text-center text-[11px]">
                {attachment.name}
              </span>
            </FilePreviewLink>
          ),
        )}
      </div>
      {preview && (
        <div
          className="mobile-overlay fixed inset-0 z-[60] flex items-center justify-center p-6"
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
