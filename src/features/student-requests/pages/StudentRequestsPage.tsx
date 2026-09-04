import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DoorOpen,
  Eye,
  Inbox,
  MoreHorizontal,
  Plus,
  Search,
  Upload,
  Wrench,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type {
  StudentRequestDraft,
  StudentRequestKind,
  StudentRequestStatus,
} from '../../../common/types'
import { MOCK_STUDENT_REQUESTS } from '../../../mocks/student-requests.mock'

const PAGE_SIZE = 5
const CURRENT_LOCATION = { building: 'Tòa A', room: 'A101', bed: 'Giường 01' }
const STATUS_CLASS: Record<StudentRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
const KIND_STYLE: Record<StudentRequestKind, { icon: typeof Wrench; tone: string }> = {
  roomTransfer: { icon: ArrowLeftRight, tone: 'soft-accent' },
  roomCheckout: { icon: DoorOpen, tone: 'soft-danger' },
  supportMaintenance: { icon: Wrench, tone: 'soft-warning' },
}
const EMPTY_DRAFT: StudentRequestDraft = {
  kind: 'roomTransfer',
  desiredBuilding: 'Tòa B',
  desiredRoom: 'B205',
  desiredBed: 'Giường 02',
  checkoutDate: '',
  issueType: 'electrical',
  issueLocation: 'room',
  priority: 'medium',
  description: '',
}

export function StudentRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [requests, setRequests] = useState(MOCK_STUDENT_REQUESTS)
  const [activeKind, setActiveKind] = useState<'all' | StudentRequestKind>('all')
  const [keyword, setKeyword] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [formKind, setFormKind] = useState<StudentRequestKind | null>(null)
  const [draft, setDraft] = useState<StudentRequestDraft>(EMPTY_DRAFT)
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
  const kindCount = (kind: StudentRequestKind) =>
    requests.filter((item) => item.kind === kind).length
  const filtered = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return requests.filter((item) => {
      const submittedDate = item.submittedAt.slice(0, 10)
      return (
        (activeKind === 'all' || item.kind === activeKind) &&
        (!search ||
          item.id.toLocaleLowerCase(locale).includes(search) ||
          t(item.summaryKey).toLocaleLowerCase(locale).includes(search)) &&
        (!fromDate || submittedDate >= fromDate) &&
        (!toDate || submittedDate <= toDate)
      )
    })
  }, [activeKind, fromDate, keyword, locale, requests, t, toDate])
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openCreate = () => {
    setFormKind(null)
    setDraft(EMPTY_DRAFT)
    setCreateOpen(true)
  }
  const selectKind = (kind: StudentRequestKind) => {
    setFormKind(kind)
    setDraft({ ...EMPTY_DRAFT, kind })
  }
  const submitRequest = (event: FormEvent) => {
    event.preventDefault()
    if (!formKind || !draft.description.trim()) {
      notify(t('studentRequests.messages.required'), 'warning')
      return
    }
    const prefix =
      formKind === 'roomTransfer' ? 'YCCP' : formKind === 'roomCheckout' ? 'YCTP' : 'YCBT'
    setRequests((current) => [
      {
        id: `${prefix}${String(current.length + 1).padStart(3, '0')}`,
        kind: formKind,
        summaryKey: `studentRequests.created.${formKind}`,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      },
      ...current,
    ])
    setPage(1)
    setActiveKind('all')
    setCreateOpen(false)
    notify(t('studentRequests.messages.created'), 'success')
  }
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const statCards = [
    { key: 'total', icon: Inbox, value: totals.total, tone: 'soft-primary' },
    { key: 'pending', icon: Clock3, value: totals.pending, tone: 'soft-warning' },
    { key: 'approved', icon: CheckCircle2, value: totals.approved, tone: 'soft-success' },
    { key: 'rejected', icon: XCircle, value: totals.rejected, tone: 'soft-danger' },
  ] as const
  const tabs: Array<{ key: 'all' | StudentRequestKind; count: number }> = [
    { key: 'all', count: requests.length },
    { key: 'roomTransfer', count: kindCount('roomTransfer') },
    { key: 'roomCheckout', count: kindCount('roomCheckout') },
    { key: 'supportMaintenance', count: kindCount('supportMaintenance') },
  ]

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('studentRequests.title')}</h1>
          <p className="text-app-muted mt-1">{t('studentRequests.subtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <span className="flex items-center gap-2">
            <Plus size={16} /> {t('studentRequests.create')}
          </span>
        </Button>
      </header>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map(({ key, icon: Icon, value, tone }) => (
          <article
            key={key}
            className="border-app-border bg-surface flex items-center gap-3 rounded-xl border p-3"
          >
            <span className={`${tone} grid h-10 w-10 place-items-center rounded-full`}>
              <Icon size={19} />
            </span>
            <div>
              <p className="text-app-muted">{t(`studentRequests.stats.${key}`)}</p>
              <p className="text-app text-[22px] font-semibold">{value}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="border-app-border shrink-0 space-y-2 border-b p-3">
          <label className="focus-group border-app-border bg-surface-muted flex items-center rounded-lg border px-3">
            <Search className="text-app-muted" size={16} />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('studentRequests.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <div className="flex flex-col justify-between gap-2 md:flex-row">
            <div className="app-scrollbar flex gap-2 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveKind(tab.key)
                    setPage(1)
                  }}
                  className={`shrink-0 rounded-lg border px-3 py-2 font-semibold ${activeKind === tab.key ? 'border-primary bg-primary text-on-primary' : 'border-app-border text-app-muted interactive-muted'}`}
                >
                  {t(`studentRequests.tabs.${tab.key}`)} ({tab.count})
                </button>
              ))}
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <DateField
                value={fromDate}
                onChange={(value) => {
                  setFromDate(value)
                  setPage(1)
                }}
                label={t('studentRequests.fromDate')}
              />
              <DateField
                value={toDate}
                onChange={(value) => {
                  setToDate(value)
                  setPage(1)
                }}
                label={t('studentRequests.toDate')}
              />
            </div>
          </div>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                {['index', 'id', 'kind', 'summary', 'submittedAt', 'status', 'actions'].map(
                  (key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`studentRequests.table.${key}`)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((request, index) => {
                const kind = KIND_STYLE[request.kind]
                const KindIcon = kind.icon
                return (
                  <tr key={request.id} className="border-app-border border-t">
                    <td className="text-app-muted px-3 py-3">
                      {(safePage - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="text-app px-3 py-3 font-semibold">{request.id}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className={`${kind.tone} grid h-8 w-8 place-items-center rounded-full`}
                        >
                          <KindIcon size={15} />
                        </span>
                        <span className="text-app font-medium">
                          {t(`studentRequests.kind.${request.kind}`)}
                        </span>
                      </span>
                    </td>
                    <td className="text-app max-w-80 px-3 py-3">{t(request.summaryKey)}</td>
                    <td className="text-app px-3 py-3">{formatDate(request.submittedAt)}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`${STATUS_CLASS[request.status]} rounded-md px-2 py-1 font-semibold`}
                      >
                        {t(`studentRequests.status.${request.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="text-primary interactive-muted flex items-center gap-1 rounded-lg px-2 py-1 font-semibold"
                        >
                          <Eye size={15} /> {t('common.view')}
                        </button>
                        <button
                          type="button"
                          aria-label={t('studentRequests.more')}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!pageItems.length && (
                <tr>
                  <td colSpan={7} className="text-app-muted py-12 text-center">
                    {t('studentRequests.noResults')}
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
      </div>

      {createOpen && (
        <div
          className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onMouseDown={() => setCreateOpen(false)}
        >
          <div
            className={`border-app-border bg-surface flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border shadow-2xl ${formKind ? 'max-w-3xl' : 'max-w-md'}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="border-app-border flex items-start justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-app text-sm font-semibold">
                  {formKind
                    ? t(`studentRequests.form.${formKind}.title`)
                    : t('studentRequests.modal.title')}
                </h2>
                <p className="text-app-muted mt-1">
                  {formKind
                    ? t('studentRequests.form.subtitle')
                    : t('studentRequests.modal.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label={t('common.close')}
                className="text-app-muted interactive-muted rounded-lg p-1"
              >
                <X size={18} />
              </button>
            </div>
            {formKind ? (
              <RequestForm
                draft={draft}
                setDraft={setDraft}
                onSubmit={submitRequest}
                onBack={() => setFormKind(null)}
              />
            ) : (
              <RequestKindPicker onSelect={selectKind} onCancel={() => setCreateOpen(false)} />
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function RequestKindPicker({
  onSelect,
  onCancel,
}: {
  onSelect: (kind: StudentRequestKind) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <div className="app-scrollbar space-y-3 overflow-y-auto p-5">
        {(['roomTransfer', 'roomCheckout', 'supportMaintenance'] as const).map((kind) => {
          const style = KIND_STYLE[kind]
          const Icon = style.icon
          return (
            <button
              key={kind}
              type="button"
              onClick={() => onSelect(kind)}
              className="border-app-border interactive-muted flex w-full items-center gap-4 rounded-xl border p-4 text-left"
            >
              <span
                className={`${style.tone} grid h-14 w-14 shrink-0 place-items-center rounded-full`}
              >
                <Icon size={26} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="text-app block text-sm">
                  {t(`studentRequests.kind.${kind}`)}
                </strong>
                <span className="text-app-muted mt-1 block leading-5">
                  {t(`studentRequests.modal.${kind}`)}
                </span>
              </span>
              <ArrowRight className="text-primary" size={20} />
            </button>
          )
        })}
      </div>
      <div className="border-app-border flex justify-end border-t p-4">
        <Button variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </>
  )
}

function RequestForm({
  draft,
  setDraft,
  onSubmit,
  onBack,
}: {
  draft: StudentRequestDraft
  setDraft: (draft: StudentRequestDraft) => void
  onSubmit: (event: FormEvent) => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const update = <K extends keyof StudentRequestDraft>(key: K, value: StudentRequestDraft[K]) =>
    setDraft({ ...draft, [key]: value })
  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="bg-primary text-on-primary grid h-6 w-6 place-items-center rounded-full font-semibold">
            1
          </span>
          <span className="text-primary font-semibold">
            {t('studentRequests.form.information')}
          </span>
          <span className="bg-app-border h-px w-24" />
          <span className="bg-surface-muted text-app-muted grid h-6 w-6 place-items-center rounded-full font-semibold">
            2
          </span>
          <span className="text-app-muted">{t('studentRequests.form.confirm')}</span>
        </div>
        {draft.kind === 'roomTransfer' && <RoomTransferFields draft={draft} update={update} />}
        {draft.kind === 'roomCheckout' && <RoomCheckoutFields draft={draft} update={update} />}
        {draft.kind === 'supportMaintenance' && <SupportFields draft={draft} update={update} />}
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button type="button" variant="secondary" onClick={onBack}>
          {t('common.cancel')}
        </Button>
        <Button type="submit">{t('studentRequests.form.submit')}</Button>
      </div>
    </form>
  )
}

type UpdateDraft = <K extends keyof StudentRequestDraft>(
  key: K,
  value: StudentRequestDraft[K],
) => void
function CurrentLocation() {
  const { t } = useTranslation()
  return (
    <div>
      <h3 className="text-app mb-2 text-sm font-semibold">
        {t('studentRequests.form.currentInfo')}
      </h3>
      <div className="grid grid-cols-3 gap-3">
        <ReadOnlyField
          label={t('studentRequests.form.building')}
          value={CURRENT_LOCATION.building}
        />
        <ReadOnlyField label={t('studentRequests.form.room')} value={CURRENT_LOCATION.room} />
        <ReadOnlyField label={t('studentRequests.form.bed')} value={CURRENT_LOCATION.bed} />
      </div>
    </div>
  )
}
function RoomTransferFields({
  draft,
  update,
}: {
  draft: StudentRequestDraft
  update: UpdateDraft
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <CurrentLocation />
      <div>
        <h3 className="text-app mb-2 text-sm font-semibold">
          {t('studentRequests.form.desiredInfo')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label={t('studentRequests.form.building')}
            value={draft.desiredBuilding}
            onChange={(value) => update('desiredBuilding', value)}
            options={['Tòa A', 'Tòa B', 'Tòa C']}
          />
          <SelectField
            label={t('studentRequests.form.room')}
            value={draft.desiredRoom}
            onChange={(value) => update('desiredRoom', value)}
            options={['A201', 'B205', 'C301']}
          />
          <SelectField
            label={t('studentRequests.form.bed')}
            value={draft.desiredBed}
            onChange={(value) => update('desiredBed', value)}
            options={['Giường 01', 'Giường 02', 'Giường 03']}
          />
        </div>
      </div>
      <DescriptionField
        label={t('studentRequests.form.transferReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
    </div>
  )
}
function RoomCheckoutFields({
  draft,
  update,
}: {
  draft: StudentRequestDraft
  update: UpdateDraft
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <CurrentLocation />
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.checkoutDate')} *
        </span>
        <input
          required
          type="date"
          value={draft.checkoutDate}
          onChange={(event) => update('checkoutDate', event.target.value)}
          className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
        />
      </label>
      <DescriptionField
        label={t('studentRequests.form.checkoutReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
    </div>
  )
}
function SupportFields({ draft, update }: { draft: StudentRequestDraft; update: UpdateDraft }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('studentRequests.form.issueType')}
          value={draft.issueType}
          onChange={(value) => update('issueType', value)}
          options={['electrical', 'plumbing', 'internet', 'appliance']}
          translate
        />
        <SelectField
          label={t('studentRequests.form.location')}
          value={draft.issueLocation}
          onChange={(value) => update('issueLocation', value)}
          options={['room', 'commonArea']}
          translate
        />
      </div>
      <CurrentLocation />
      <fieldset>
        <legend className="text-app mb-2 font-semibold">
          {t('studentRequests.form.priority')} *
        </legend>
        <div className="flex gap-6">
          {(['low', 'medium', 'high'] as const).map((value) => (
            <label key={value} className="text-app flex items-center gap-2">
              <input
                type="radio"
                checked={draft.priority === value}
                onChange={() => update('priority', value)}
                className="accent-primary"
              />
              {t(`studentRequests.priority.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <DescriptionField
        label={t('studentRequests.form.description')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
      <button
        type="button"
        className="border-primary text-primary flex items-center gap-2 rounded-lg border border-dashed px-4 py-3 font-semibold"
      >
        <Upload size={16} /> {t('studentRequests.form.addImages')}
      </button>
    </div>
  )
}
function DescriptionField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label className="block">
      <span className="text-app mb-1 block font-semibold">{label} *</span>
      <textarea
        required
        maxLength={500}
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('studentRequests.form.descriptionPlaceholder')}
        className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
      />
      <span className="text-app-muted mt-1 block text-right">{value.length}/500</span>
    </label>
  )
}
function SelectField({
  label,
  value,
  onChange,
  options,
  translate = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  translate?: boolean
}) {
  const { t } = useTranslation()
  return (
    <label>
      <span className="text-app mb-1 block">{label}</span>
      <Dropdown
        value={value}
        onChange={onChange}
        options={options.map((option) => ({
          value: option,
          label: translate ? t(`studentRequests.options.${option}`) : option,
        }))}
      />
    </label>
  )
}
function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-app-muted mb-1 block">{label}</span>
      <div className="border-app-border bg-surface-muted text-app rounded-lg border p-2.5 font-medium">
        {value}
      </div>
    </div>
  )
}
function DateField({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <label className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border px-2">
      <CalendarDays className="text-app-muted" size={15} />
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="text-app min-w-0 bg-transparent py-2 outline-none"
      />
    </label>
  )
}
