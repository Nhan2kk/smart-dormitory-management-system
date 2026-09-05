import { Eye, MoreVertical, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type {
  RegistrationAudience,
  RegistrationCampaign,
  RegistrationCampaignStatus,
} from '../../../common/types'
import { MOCK_REGISTRATION_CAMPAIGNS } from '../../../mocks/registration-campaigns.mock'

const PAGE_SIZE = 6
const STATUS_CLASS: Record<RegistrationCampaignStatus, string> = {
  open: 'soft-success',
  upcoming: 'soft-warning',
  closed: 'bg-surface-muted text-app-muted',
  draft: 'soft-primary',
}
const ACADEMIC_YEARS = ['2026 - 2027', '2025 - 2026', '2024 - 2025']
const SEMESTERS = ['semester1', 'semester2', 'summer'] as const

const emptyAudiences = (): RegistrationAudience[] =>
  ['firstYear', 'secondYear', 'thirdYear', 'fourthYear'].map((name, index) => ({
    id: `new-${index + 1}`,
    name: `registrationCampaign.audiences.${name}`,
    registrationStart: '',
    registrationEnd: '',
    quota: 0,
  }))

export function RegistrationCampaignsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [campaigns, setCampaigns] = useState(MOCK_REGISTRATION_CAMPAIGNS)
  const [tab, setTab] = useState<'list' | 'timeline'>('list')
  const [keyword, setKeyword] = useState('')
  const [academicYear, setAcademicYear] = useState('all')
  const [semester, setSemester] = useState('all')
  const [status, setStatus] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<RegistrationCampaign | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const filtered = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return campaigns.filter((item) => {
      const start = item.registrationStart.slice(0, 10)
      return (
        (!search ||
          item.code.toLocaleLowerCase(locale).includes(search) ||
          item.name.toLocaleLowerCase(locale).includes(search)) &&
        (academicYear === 'all' || item.academicYear === academicYear) &&
        (semester === 'all' || item.semester === semester) &&
        (status === 'all' || item.status === status) &&
        (!fromDate || start >= fromDate) &&
        (!toDate || start <= toDate)
      )
    })
  }, [academicYear, campaigns, fromDate, keyword, locale, semester, status, toDate])
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const resetFilters = () => {
    setKeyword('')
    setAcademicYear('all')
    setSemester('all')
    setStatus('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale).format(new Date(`${value}T00:00:00`))

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('registrationCampaign.title')}</h1>
          <p className="text-app-muted mt-1">{t('registrationCampaign.description')}</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <span className="flex items-center gap-2">
            <Plus size={16} /> {t('registrationCampaign.create')}
          </span>
        </Button>
      </header>

      <div className="border-app-border flex shrink-0 gap-5 border-b">
        {(['list', 'timeline'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`${tab === item ? 'border-primary text-primary' : 'border-transparent text-app-muted'} border-b-2 px-1 py-2.5 font-semibold`}
          >
            {t(`registrationCampaign.tabs.${item}`)}
          </button>
        ))}
      </div>

      <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <div className="border-app-border grid shrink-0 gap-2 border-b p-3 lg:grid-cols-[minmax(230px,1.4fr)_repeat(3,minmax(130px,0.65fr))_minmax(260px,1.2fr)_auto]">
          <label className="focus-group border-app-border bg-surface-muted flex min-w-0 items-center rounded-lg border px-3">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('registrationCampaign.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <FilterDropdown
            value={academicYear}
            onChange={setAcademicYear}
            allLabel={t('registrationCampaign.filters.allYears')}
            options={ACADEMIC_YEARS.map((value) => ({ value, label: value }))}
          />
          <FilterDropdown
            value={semester}
            onChange={setSemester}
            allLabel={t('registrationCampaign.filters.allSemesters')}
            options={SEMESTERS.map((value) => ({
              value,
              label: t(`registrationCampaign.semesters.${value}`),
            }))}
          />
          <FilterDropdown
            value={status}
            onChange={setStatus}
            allLabel={t('registrationCampaign.filters.allStatuses')}
            options={(['open', 'upcoming', 'closed', 'draft'] as const).map((value) => ({
              value,
              label: t(`registrationCampaign.status.${value}`),
            }))}
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              aria-label={t('registrationCampaign.filters.fromDate')}
              className="border-app-border bg-surface text-app focus-token min-w-0 flex-1 rounded-lg border px-2 py-2"
            />
            <span className="text-app-muted">→</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              aria-label={t('registrationCampaign.filters.toDate')}
              className="border-app-border bg-surface text-app focus-token min-w-0 flex-1 rounded-lg border px-2 py-2"
            />
          </div>
          <Button variant="secondary" onClick={resetFilters}>
            <span className="flex items-center justify-center gap-2 whitespace-nowrap">
              <RotateCcw size={15} /> {t('registrationCampaign.filters.reset')}
            </span>
          </Button>
        </div>

        {tab === 'list' ? (
          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[1180px] border-collapse whitespace-nowrap">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  {[
                    'index',
                    'code',
                    'name',
                    'academicYear',
                    'semester',
                    'registrationTime',
                    'quota',
                    'registered',
                    'status',
                    'actions',
                  ].map((key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`registrationCampaign.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item, index) => (
                  <tr key={item.id} className="cursor-pointer" onClick={() => setSelected(item)}>
                    <td data-column="index" className="text-app-muted px-3 py-3">
                      {(safePage - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="text-app px-3 py-3 font-semibold">{item.code}</td>
                    <td className="text-app px-3 py-3">{item.name}</td>
                    <td className="text-app px-3 py-3">{item.academicYear}</td>
                    <td className="text-app px-3 py-3">
                      {t(`registrationCampaign.semesters.${item.semester}`)}
                    </td>
                    <td className="text-app px-3 py-3">
                      {formatDateTime(item.registrationStart)} –{' '}
                      {formatDateTime(item.registrationEnd)}
                    </td>
                    <td className="text-app px-3 py-3 text-center">
                      {item.quota.toLocaleString(locale)}
                    </td>
                    <td className="text-app px-3 py-3 text-center">
                      {item.registered.toLocaleString(locale)}
                    </td>
                    <td data-column="status" className="px-3 py-3">
                      <span className={`${STATUS_CLASS[item.status]} status-badge`}>
                        {t(`registrationCampaign.status.${item.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-center gap-1">
                        <IconButton icon={<Eye size={15} />} label={t('common.view')} />
                        <IconButton
                          icon={<MoreVertical size={15} />}
                          label={t('registrationCampaign.moreActions')}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageItems.length && (
                  <tr>
                    <td colSpan={10} className="text-app-muted py-12 text-center">
                      {t('registrationCampaign.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <TimelineView
            campaigns={filtered}
            locale={locale}
            formatDateTime={formatDateTime}
            formatDate={formatDate}
            onView={setSelected}
          />
        )}

        {tab === 'list' && (
          <div className="border-app-border shrink-0 border-t p-3">
            <Pagination
              currentPage={safePage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      {selected && (
        <DetailsModal campaign={selected} locale={locale} onClose={() => setSelected(null)} />
      )}
      {showCreate && (
        <CreateCampaignModal
          onClose={() => setShowCreate(false)}
          onSave={(campaign, publish) => {
            setCampaigns((current) => [
              { ...campaign, status: publish ? 'upcoming' : 'draft' },
              ...current,
            ])
            setShowCreate(false)
            notify(
              t(
                publish
                  ? 'registrationCampaign.messages.published'
                  : 'registrationCampaign.messages.saved',
              ),
              'success',
            )
          }}
        />
      )}
    </div>
  )
}

function FilterDropdown({
  value,
  onChange,
  allLabel,
  options,
}: {
  value: string
  onChange: (value: string) => void
  allLabel: string
  options: Array<{ value: string; label: string }>
}) {
  return (
    <Dropdown
      value={value}
      onChange={onChange}
      options={[{ value: 'all', label: allLabel }, ...options]}
    />
  )
}

function TimelineView({
  campaigns,
  locale,
  formatDateTime,
  formatDate,
  onView,
}: {
  campaigns: RegistrationCampaign[]
  locale: string
  formatDateTime: (value: string) => string
  formatDate: (value: string) => string
  onView: (campaign: RegistrationCampaign) => void
}) {
  const { t } = useTranslation()
  const groups = Array.from(new Set(campaigns.map((item) => item.academicYear)))
  return (
    <div className="app-scrollbar min-h-0 flex-1 overflow-auto p-3">
      <div className="border-primary/40 relative ml-2 space-y-4 border-l-2 pl-5">
        {groups.map((year) => (
          <section key={year} className="relative">
            <span className="border-primary bg-surface absolute top-1 -left-[28px] h-3.5 w-3.5 rounded-full border-4" />
            <h2 className="text-app mb-2 text-sm font-semibold">
              {t('registrationCampaign.timelineYear', { year })}
            </h2>
            <div className="app-scrollbar overflow-x-auto rounded-lg">
              <table className="w-full min-w-[1050px] border-collapse whitespace-nowrap">
                <thead className="table-head text-app-muted">
                  <tr>
                    {[
                      'index',
                      'name',
                      'semester',
                      'registrationTime',
                      'quota',
                      'registered',
                      'stayTime',
                      'status',
                      'actions',
                    ].map((key) => (
                      <th key={key} className="px-3 py-2 font-semibold">
                        {t(`registrationCampaign.table.${key}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {campaigns
                    .filter((item) => item.academicYear === year)
                    .map((item, index) => (
                      <tr key={item.id} className="cursor-pointer" onClick={() => onView(item)}>
                        <td data-column="index" className="text-app-muted px-3 py-2.5">
                          {index + 1}
                        </td>
                        <td className="text-app px-3 py-2.5">
                          {item.name}
                          <p className="text-app-muted">{item.code}</p>
                        </td>
                        <td className="text-app px-3 py-2.5">
                          {t(`registrationCampaign.semesters.${item.semester}`)}
                        </td>
                        <td className="text-app px-3 py-2.5">
                          {formatDateTime(item.registrationStart)} –{' '}
                          {formatDateTime(item.registrationEnd)}
                        </td>
                        <td className="text-app px-3 py-2.5 text-center">
                          {item.quota.toLocaleString(locale)}
                        </td>
                        <td className="text-app px-3 py-2.5 text-center">
                          {item.registered.toLocaleString(locale)}
                        </td>
                        <td className="text-app px-3 py-2.5">
                          {formatDate(item.stayStart)} – {formatDate(item.stayEnd)}
                        </td>
                        <td data-column="status" className="px-3 py-2.5">
                          <span className={`${STATUS_CLASS[item.status]} status-badge`}>
                            {t(`registrationCampaign.status.${item.status}`)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <IconButton icon={<Eye size={15} />} label={t('common.view')} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function DetailsModal({
  campaign,
  locale,
  onClose,
}: {
  campaign: RegistrationCampaign
  locale: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const percentage = Math.min(100, Math.round((campaign.registered / campaign.quota) * 100))
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <section
        className="border-app-border bg-surface w-full max-w-2xl overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <ModalHeader title={t('registrationCampaign.details.title')} onClose={onClose} />
        <div className="app-scrollbar max-h-[72vh] overflow-y-auto p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-app text-[22px] font-semibold">{campaign.code}</h2>
                <span className={`${STATUS_CLASS[campaign.status]} status-badge`}>
                  {t(`registrationCampaign.status.${campaign.status}`)}
                </span>
              </div>
              <p className="text-app mt-1 font-semibold">{campaign.name}</p>
              <p className="text-app-muted mt-1">
                {campaign.academicYear} · {t(`registrationCampaign.semesters.${campaign.semester}`)}
              </p>
            </div>
            <Button variant="secondary">
              <span className="flex items-center gap-2">
                <Pencil size={15} /> {t('common.edit')}
              </span>
            </Button>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <dl className="space-y-3">
              <Detail
                label={t('registrationCampaign.table.registrationTime')}
                value={`${new Date(campaign.registrationStart).toLocaleString(locale)} – ${new Date(campaign.registrationEnd).toLocaleString(locale)}`}
              />
              <Detail
                label={t('registrationCampaign.table.stayTime')}
                value={`${new Date(`${campaign.stayStart}T00:00`).toLocaleDateString(locale)} – ${new Date(`${campaign.stayEnd}T00:00`).toLocaleDateString(locale)}`}
              />
              <Detail
                label={t('registrationCampaign.details.createdBy')}
                value={`${campaign.createdBy} · ${new Date(campaign.createdAt).toLocaleString(locale)}`}
              />
            </dl>
            <div className="border-app-border border-l pl-4">
              <Detail
                label={t('registrationCampaign.table.quota')}
                value={campaign.quota.toLocaleString(locale)}
              />
              <div className="mt-3">
                <Detail
                  label={t('registrationCampaign.table.registered')}
                  value={`${campaign.registered.toLocaleString(locale)} (${percentage}%)`}
                />
                <div className="bg-surface-muted mt-2 h-2 overflow-hidden rounded-full">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
              <div className="mt-3">
                <Detail
                  label={t('registrationCampaign.details.description')}
                  value={campaign.description}
                />
              </div>
            </div>
          </div>
          <h3 className="text-app mt-5 mb-2 text-sm font-semibold">
            {t('registrationCampaign.allocation')}
          </h3>
          <div className="app-scrollbar overflow-x-auto">
            <table className="w-full min-w-[650px] border-collapse">
              <thead className="table-head text-app-muted">
                <tr>
                  {['index', 'audience', 'registrationTime', 'quota'].map((key) => (
                    <th key={key} className="px-3 py-2 font-semibold">
                      {t(`registrationCampaign.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {campaign.audiences.map((audience, index) => (
                  <tr key={audience.id}>
                    <td data-column="index" className="px-3 py-2.5">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5">{t(audience.name)}</td>
                    <td className="px-3 py-2.5">
                      {new Date(audience.registrationStart).toLocaleString(locale)} –{' '}
                      {new Date(audience.registrationEnd).toLocaleString(locale)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {audience.quota.toLocaleString(locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="border-app-border flex justify-end border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
        </div>
      </section>
    </div>
  )
}

function CreateCampaignModal({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (campaign: RegistrationCampaign, publish: boolean) => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0])
  const [semester, setSemester] = useState<(typeof SEMESTERS)[number]>('semester1')
  const [stayStart, setStayStart] = useState('')
  const [stayEnd, setStayEnd] = useState('')
  const [quota, setQuota] = useState(0)
  const [description, setDescription] = useState('')
  const [audiences, setAudiences] = useState(emptyAudiences)
  const allocated = audiences.reduce((total, item) => total + Number(item.quota || 0), 0)
  const submit = (publish: boolean) => {
    const starts = audiences
      .map((item) => item.registrationStart)
      .filter(Boolean)
      .sort()
    const ends = audiences
      .map((item) => item.registrationEnd)
      .filter(Boolean)
      .sort()
    onSave(
      {
        id: `campaign-${Date.now()}`,
        code: `DK${String(Date.now()).slice(-4)}`,
        name,
        academicYear,
        semester,
        registrationStart: starts[0] || `${stayStart}T08:00`,
        registrationEnd: ends.at(-1) || `${stayStart}T23:59`,
        stayStart,
        stayEnd,
        quota,
        registered: 0,
        status: 'draft',
        description,
        createdBy: 'Hồ Quang Nhân',
        createdAt: new Date().toISOString(),
        audiences,
      },
      publish,
    )
  }
  const updateAudience = (id: string, changes: Partial<RegistrationAudience>) =>
    setAudiences((current) =>
      current.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    )
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <form
        className="border-app-border bg-surface flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault()
          submit(true)
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <ModalHeader title={t('registrationCampaign.form.title')} onClose={onClose} />
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <h3 className="text-app text-sm font-semibold">
            {t('registrationCampaign.form.general')}
          </h3>
          <Field label={t('registrationCampaign.form.name')} required>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="form-input"
              placeholder={t('registrationCampaign.form.namePlaceholder')}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('registrationCampaign.table.academicYear')} required>
              <Dropdown
                value={academicYear}
                onChange={setAcademicYear}
                options={ACADEMIC_YEARS.map((value) => ({ value, label: value }))}
              />
            </Field>
            <Field label={t('registrationCampaign.table.semester')} required>
              <Dropdown
                value={semester}
                onChange={(value) => setSemester(value as typeof semester)}
                options={SEMESTERS.map((value) => ({
                  value,
                  label: t(`registrationCampaign.semesters.${value}`),
                }))}
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('registrationCampaign.form.stayStart')} required>
              <input
                required
                type="date"
                value={stayStart}
                onChange={(event) => setStayStart(event.target.value)}
                className="form-input"
              />
            </Field>
            <Field label={t('registrationCampaign.form.stayEnd')} required>
              <input
                required
                type="date"
                value={stayEnd}
                onChange={(event) => setStayEnd(event.target.value)}
                className="form-input"
              />
            </Field>
          </div>
          <Field label={t('registrationCampaign.table.quota')} required>
            <input
              required
              min={1}
              type="number"
              value={quota || ''}
              onChange={(event) => setQuota(Number(event.target.value))}
              className="form-input"
            />
          </Field>
          <Field label={t('registrationCampaign.details.description')}>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              className="form-input resize-none"
            />
          </Field>
          <h3 className="text-app text-sm font-semibold">{t('registrationCampaign.allocation')}</h3>
          <div className="app-scrollbar overflow-x-auto">
            <table className="w-full min-w-[720px] table-fixed border-collapse">
              <colgroup>
                <col className="w-14" />
                <col className="w-48" />
                <col />
                <col />
                <col className="w-28" />
                <col className="w-16" />
              </colgroup>
              <thead className="table-head text-app-muted">
                <tr>
                  {['index', 'audience', 'fromDate', 'toDate', 'quota', 'actions'].map((key) => (
                    <th key={key} className="px-2 py-2 font-semibold">
                      {t(`registrationCampaign.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {audiences.map((item, index) => (
                  <tr key={item.id}>
                    <td data-column="index" className="px-2 py-2">
                      {index + 1}
                    </td>
                    <td className="px-2 py-2">{t(item.name)}</td>
                    <td className="px-2 py-2">
                      <input
                        required
                        type="datetime-local"
                        value={item.registrationStart}
                        onChange={(event) =>
                          updateAudience(item.id, { registrationStart: event.target.value })
                        }
                        className="form-input"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        required
                        type="datetime-local"
                        value={item.registrationEnd}
                        onChange={(event) =>
                          updateAudience(item.id, { registrationEnd: event.target.value })
                        }
                        className="form-input"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        required
                        min={0}
                        type="number"
                        value={item.quota || ''}
                        onChange={(event) =>
                          updateAudience(item.id, { quota: Number(event.target.value) })
                        }
                        className="form-input"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setAudiences((current) => current.filter((row) => row.id !== item.id))
                        }
                        className="text-danger interactive-muted rounded-lg p-2"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() =>
              setAudiences((current) => [
                ...current,
                {
                  id: `new-${Date.now()}`,
                  name: 'registrationCampaign.audiences.other',
                  registrationStart: '',
                  registrationEnd: '',
                  quota: 0,
                },
              ])
            }
            className="border-primary text-primary interactive-muted flex items-center gap-2 rounded-lg border px-3 py-2 font-semibold"
          >
            <Plus size={15} /> {t('registrationCampaign.form.addAudience')}
          </button>
          <div
            className={`${allocated === quota ? 'soft-success' : 'soft-warning'} flex justify-between rounded-lg p-3`}
          >
            <span>{t('registrationCampaign.form.allocated')}</span>
            <strong>
              {allocated.toLocaleString()} / {quota.toLocaleString()}
            </strong>
          </div>
        </div>
        <div className="border-app-border grid shrink-0 grid-cols-3 gap-2 border-t p-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="button" variant="secondary" onClick={() => submit(false)}>
            {t('registrationCampaign.form.saveDraft')}
          </Button>
          <Button type="submit" disabled={!name || quota < 1 || allocated !== quota}>
            {t('registrationCampaign.form.publish')}
          </Button>
        </div>
      </form>
    </div>
  )
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
      <h2 className="text-app text-sm font-semibold">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        className="text-app-muted interactive-muted rounded-lg p-2"
        aria-label={title}
      >
        <X size={18} />
      </button>
    </div>
  )
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-app-muted">{label}</dt>
      <dd className="text-app mt-1 font-medium">{value}</dd>
    </div>
  )
}
function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="text-app mb-1 block font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
    </label>
  )
}
function IconButton({ icon, label }: { icon: ReactNode; label: string }) {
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
