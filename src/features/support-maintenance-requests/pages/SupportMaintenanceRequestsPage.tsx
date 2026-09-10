import {
  Building2,
  Check,
  Clock3,
  Eye,
  Filter,
  Image,
  MoreVertical,
  RotateCcw,
  Search,
  Wrench,
  Zap,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  BuildingRecord,
  SupportMaintenancePriority,
  SupportMaintenanceRequest,
  SupportMaintenanceStatus,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { supportMaintenanceRequestApi } from '../api/support-maintenance-request.api'
import { useSupportMaintenanceRequestsAdmin } from '../hooks/useSupportMaintenanceRequestsAdmin'

const STATUS_CLASS: Record<SupportMaintenanceStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
const PRIORITY_CLASS: Record<SupportMaintenancePriority, string> = {
  high: 'soft-danger',
  medium: 'soft-warning',
  low: 'soft-primary',
}

export function SupportMaintenanceRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [issueType, setIssueType] = useState('all')
  const [priority, setPriority] = useState('all')
  const [building, setBuilding] = useState('all')
  const [showAdvanced, setShowAdvanced] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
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

  useEffect(() => {
    if (!selectedId && items.length > 0) setSelectedId(items[0].id)
  }, [items, selectedId])

  const selected = items.find((item) => item.id === selectedId) ?? null
  const allSelected = items.length > 0 && items.every((item) => selectedRows.includes(item.id))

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
  const updateStatus = async (nextStatus: 'approved' | 'rejected') => {
    if (!selected) return
    setIsProcessing(true)
    try {
      if (nextStatus === 'approved') await supportMaintenanceRequestApi.approve(selected.id, note)
      else await supportMaintenanceRequestApi.reject(selected.id, note)
      setNote('')
      await reload()
      notify(
        t(
          nextStatus === 'approved'
            ? 'supportMaintenance.messages.approved'
            : 'supportMaintenance.messages.rejected',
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
    { value: 'all', label: t('supportMaintenance.filters.allBuildings') },
    ...buildings.map((item) => ({ value: item.id, label: item.name })),
  ]
  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('supportMaintenance.title')}</h1>
      </header>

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
                    ...(['pending', 'approved', 'rejected'] as const).map((value) => ({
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
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={(event) =>
                        setSelectedRows((current) =>
                          event.target.checked
                            ? Array.from(new Set([...current, ...items.map((item) => item.id)]))
                            : current.filter((id) => !items.some((item) => item.id === id)),
                        )
                      }
                      aria-label={t('supportMaintenance.table.selectAll')}
                      className="accent-primary h-4 w-4"
                    />
                  </th>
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
                    'actions',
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
                    <td colSpan={11} className="text-app-muted py-12 text-center">
                      {t('common.loading', { defaultValue: 'Đang tải...' })}
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  items.map((request, index) => (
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
                          aria-label={t('supportMaintenance.table.selectRow', { id: request.id })}
                          className="accent-primary h-4 w-4"
                        />
                      </td>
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
                      <td className="px-3 py-2.5">
                        <div className="flex">
                          <ActionButton label={t('common.view')} icon={<Eye size={15} />} />
                          <ActionButton
                            label={t('supportMaintenance.moreActions')}
                            icon={<MoreVertical size={15} />}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                {!isLoading && items.length === 0 && (
                  <tr>
                    <td colSpan={11} className="text-app-muted py-12 text-center">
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

        <RequestDetails
          request={selected}
          locale={locale}
          note={note}
          isProcessing={isProcessing}
          onNoteChange={setNote}
          onClose={() => setSelectedId('')}
          onApprove={() => void updateStatus('approved')}
          onReject={() => void updateStatus('rejected')}
        />
      </div>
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
  isProcessing,
  onNoteChange,
  onClose,
  onApprove,
  onReject,
}: {
  request: SupportMaintenanceRequest | null
  locale: string
  note: string
  isProcessing: boolean
  onNoteChange: (value: string) => void
  onClose: () => void
  onApprove: () => void
  onReject: () => void
}) {
  const { t } = useTranslation()
  if (!request)
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('supportMaintenance.details.empty')}
      </aside>
    )
  const submittedAt = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(request.submittedAt))
  return (
    <aside className="border-app-border bg-surface flex min-h-[440px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('supportMaintenance.details.title')}</h2>
        <span className={`${STATUS_CLASS[request.status]} status-badge whitespace-nowrap`}>
          {t(`supportMaintenance.status.${request.status}`)}
        </span>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{request.id}</strong>
          <span className="text-app-muted flex items-center gap-1">
            <Clock3 size={14} /> {submittedAt}
          </span>
        </div>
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
            <Info label={t('supportMaintenance.details.className')} value={request.className} />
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
              icon={request.issueType === 'electrical' ? <Zap size={15} /> : <Wrench size={15} />}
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
          title={`${t('supportMaintenance.details.attachments')} (${request.attachmentNames.length})`}
        >
          {request.attachmentNames.length ? (
            <div className="grid grid-cols-2 gap-2">
              {request.attachmentNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="border-app-border interactive-muted flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border p-2"
                >
                  <Image className="text-primary" size={22} />
                  <span className="text-app max-w-full truncate">{name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-app-muted">{t('supportMaintenance.details.noAttachments')}</p>
          )}
        </DetailSection>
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
                  {item.occurredAt && <p className="text-app-muted">{submittedAt}</p>}
                </div>
              </div>
            ))}
          </div>
        </DetailSection>
        <DetailSection title={t('supportMaintenance.details.processingNote')}>
          <textarea
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={t('supportMaintenance.details.notePlaceholder')}
            rows={3}
            className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
          />
        </DetailSection>
      </div>
      <div className="border-app-border grid shrink-0 grid-cols-3 gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button
          variant="danger"
          onClick={onReject}
          disabled={isProcessing || request.status !== 'pending'}
        >
          {t('supportMaintenance.actions.reject')}
        </Button>
        <Button onClick={onApprove} disabled={isProcessing || request.status !== 'pending'}>
          {t('supportMaintenance.actions.approve')}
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
    <div className="grid grid-cols-[105px_1fr] gap-3 p-3">
      <span className="text-app-muted">{label}</span>
      <span className="text-app flex gap-2 font-medium">
        {icon && <span className="text-primary shrink-0">{icon}</span>}
        {value}
      </span>
    </div>
  )
}
function ActionButton({ label, icon }: { label: string; icon: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
    >
      {icon}
    </button>
  )
}
