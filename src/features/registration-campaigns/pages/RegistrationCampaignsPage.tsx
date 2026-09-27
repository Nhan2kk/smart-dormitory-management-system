import { Eye, MoreVertical, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type {
  BuildingRecord,
  RegistrationCampaign,
  RegistrationCampaignStatus,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { registrationCampaignApi, type CampaignSaveBody } from '../api/registration-campaign.api'

const STATUS_CLASS: Record<RegistrationCampaignStatus, string> = {
  open: 'soft-success',
  upcoming: 'soft-warning',
  closed: 'bg-surface-muted text-app-muted',
  cancelled: 'bg-surface-muted text-app-muted',
}

// Mỗi đợt hiện chỉ được cấu hình đúng một nhóm đối tượng, mã cố định "ALL" — BE chưa
// xác định được nhóm sinh viên từ hồ sơ học tập (xem FE_REGISTRATION_CAMPAIGN_INTEGRATION.md mục 6).
const ALL_AUDIENCE_CODE = 'ALL'

const checkInRange = (campaign: RegistrationCampaign) => {
  const starts = campaign.audiences.map((item) => item.checkInStart).filter(Boolean).sort()
  const ends = campaign.audiences.map((item) => item.checkInEnd).filter(Boolean).sort()
  return starts.length && ends.length ? { start: starts[0], end: ends[ends.length - 1] } : null
}

export function RegistrationCampaignsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [campaigns, setCampaigns] = useState<RegistrationCampaign[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [tab, setTab] = useState<'list' | 'timeline'>('list')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selected, setSelected] = useState<RegistrationCampaign | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState<RegistrationCampaign | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      registrationCampaignApi.search({
        page: page - 1, size: pageSize, keyword: keyword.trim() || undefined,
        status: status === 'all' ? undefined : status.toUpperCase(),
        fromDate: fromDate || undefined, toDate: toDate || undefined,
      }).then((result) => {
        if (!active) return
        setCampaigns(result.content)
        setTotalItems(result.totalElements)
        setError('')
        setLoading(false)
      }).catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'))
        setLoading(false)
      })
    }, keyword ? 300 : 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [fromDate, keyword, page, pageSize, refreshKey, status, toDate, t])
  useEffect(() => {
    const timer = window.setInterval(() => setRefreshKey((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const safePage = page
  const pageItems = campaigns
  const reload = () => setRefreshKey((value) => value + 1)
  const openDetails = async (campaign: RegistrationCampaign) => {
    try { setSelected(await registrationCampaignApi.details(campaign.id)) }
    catch (cause) { notify(cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'), 'error') }
  }
  const changeState = async (campaign: RegistrationCampaign, action: 'close' | 'cancel') => {
    if (!window.confirm(t(`registrationCampaign.confirm.${action}`))) return
    try {
      await registrationCampaignApi[action](campaign.id)
      setSelected(null)
      reload()
      notify(t('registrationCampaign.messages.updated'), 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'), 'error')
    }
  }

  const resetFilters = () => {
    setKeyword('')
    setStatus('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('registrationCampaign.title')}</h1>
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
        <div className="border-app-border grid shrink-0 gap-2 border-b p-3 lg:grid-cols-[minmax(230px,1.4fr)_minmax(150px,0.65fr)_minmax(260px,1.2fr)_auto]">
          <label className="focus-group border-app-border bg-surface flex min-w-0 items-center rounded-lg border px-3">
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
            value={status}
            onChange={setStatus}
            allLabel={t('registrationCampaign.filters.allStatuses')}
            options={(['open', 'upcoming', 'closed', 'cancelled'] as const).map((value) => ({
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

        {error && <div role="alert" className="text-danger p-3">{error} <button type="button" className="underline" onClick={reload}>{t('registrationCampaign.retry')}</button></div>}
        {loading && <div className="text-app-muted p-3">{t('registrationCampaign.loading')}</div>}
        {tab === 'list' ? (
          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[980px] border-collapse whitespace-nowrap">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  {[
                    'index',
                    'code',
                    'name',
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
                  <tr key={item.id} className="cursor-pointer" onClick={() => void openDetails(item)}>
                    <td data-column="index" className="text-app-muted px-3 py-3">
                      {(safePage - 1) * pageSize + index + 1}
                    </td>
                    <td className="text-app px-3 py-3 font-semibold">{item.code}</td>
                    <td className="text-app px-3 py-3">{item.name}</td>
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
                        <IconButton icon={<Eye size={15} />} label={t('common.view')} onClick={() => void openDetails(item)} />
                        {item.status === 'upcoming' && !item.hasRegistrations && <IconButton icon={<Pencil size={15} />} label={t('common.edit')} onClick={() => setEditing(item)} />}
                        {item.status === 'open' && <IconButton icon={<MoreVertical size={15} />} label={t('registrationCampaign.actions.close')} onClick={() => void changeState(item, 'close')} />}
                        {!item.hasRegistrations && item.status !== 'cancelled' && <IconButton icon={<Trash2 size={15} />} label={t('registrationCampaign.actions.cancel')} onClick={() => void changeState(item, 'cancel')} />}
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageItems.length && (
                  <tr>
                    <td colSpan={8}className="text-app-muted py-12 text-center">
                      {t('registrationCampaign.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <TimelineView
            campaigns={campaigns}
            locale={locale}
            formatDateTime={formatDateTime}
            onView={(item) => void openDetails(item)}
          />
        )}

        {(
          <div className="border-app-border shrink-0 border-t p-3">
            <Pagination
              currentPage={safePage}
              totalItems={totalItems}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageSizeChange={setPageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      {selected && (
        <DetailsModal campaign={selected} locale={locale} onClose={() => setSelected(null)} onEdit={() => { setEditing(selected); setSelected(null) }} onCloseEarly={() => void changeState(selected, 'close')} onCancel={() => void changeState(selected, 'cancel')} />
      )}
      {showCreate && (
        <CreateCampaignModal
          onClose={() => setShowCreate(false)}
          onSave={async (body) => {
            await registrationCampaignApi.create(body)
            setShowCreate(false)
            setPage(1)
            reload()
            notify(t('registrationCampaign.messages.created'), 'success')
          }}
        />
      )}
      {editing && <CreateCampaignModal initial={editing} onClose={() => setEditing(null)} onSave={async (body) => {
        await registrationCampaignApi.update(editing.id, { ...body, version: editing.version })
        setEditing(null)
        reload()
        notify(t('registrationCampaign.messages.updated'), 'success')
      }} />}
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
  onView,
}: {
  campaigns: RegistrationCampaign[]
  locale: string
  formatDateTime: (value: string) => string
  onView: (campaign: RegistrationCampaign) => void
}) {
  const { t } = useTranslation()
  const yearOf = (item: RegistrationCampaign) => new Date(item.registrationStart).getFullYear()
  const groups = Array.from(new Set(campaigns.map(yearOf)))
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
                      'registrationTime',
                      'quota',
                      'registered',
                      'checkInTime',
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
                    .filter((item) => yearOf(item) === year)
                    .map((item, index) => {
                      const checkIn = checkInRange(item)
                      return (
                        <tr key={item.id} className="cursor-pointer" onClick={() => onView(item)}>
                          <td data-column="index" className="text-app-muted px-3 py-2.5">
                            {index + 1}
                          </td>
                          <td className="text-app px-3 py-2.5">
                            {item.name}
                            <p className="text-app-muted">{item.code}</p>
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
                            {checkIn ? `${formatDateTime(checkIn.start)} – ${formatDateTime(checkIn.end)}` : '—'}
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
                      )
                    })}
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
  onEdit,
  onCloseEarly,
  onCancel,
}: {
  campaign: RegistrationCampaign
  locale: string
  onClose: () => void
  onEdit: () => void
  onCloseEarly: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const percentage = campaign.quota ? Math.min(100, Math.round((campaign.registered / campaign.quota) * 100)) : 0
  const dateTime = (value: string) => value ? new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(value)) : '—'
  const range = (start: string, end: string) => `${dateTime(start)} – ${dateTime(end)}`
  const scope = campaign.scopeType === 'SELECTED_BUILDINGS'
    ? `${t('registrationCampaign.scopes.SELECTED_BUILDINGS')} (${campaign.selectedBuildingIds?.length ?? 0})`
    : t('registrationCampaign.scopes.ALL_BUILDINGS')
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <section
        className="border-app-border bg-surface w-full max-w-4xl overflow-hidden rounded-xl border shadow-2xl"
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
            </div>
            {campaign.status === 'upcoming' && !campaign.hasRegistrations && <Button variant="secondary" onClick={onEdit}>
              <span className="flex items-center gap-2">
                <Pencil size={15} /> {t('common.edit')}
              </span>
            </Button>}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <dl className="space-y-3">
              <Detail
                label={t('registrationCampaign.table.registrationTime')}
                value={range(campaign.registrationStart, campaign.registrationEnd)}
              />
              <Detail label={t('registrationCampaign.form.scope')} value={scope} />
              <Detail
                label={t('registrationCampaign.details.createdBy')}
                value={`${campaign.createdBy} · ${dateTime(campaign.createdAt)}`}
              />
              <Detail
                label={t('registrationCampaign.form.checkInInstructions')}
                value={campaign.checkInInstructions || '—'}
              />
            </dl>
            <div className="border-app-border md:border-l md:pl-4">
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
                  value={campaign.description || '—'}
                />
              </div>
            </div>
          </div>
          <h3 className="text-app mt-5 mb-2 text-sm font-semibold">
            {t('registrationCampaign.allocation')}
          </h3>
          <div className="app-scrollbar overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead className="table-head text-app-muted">
                <tr>
                  {['index', 'audience', 'registrationTime', 'checkInTime', 'quota'].map((key) => (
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
                      {range(audience.registrationStart, audience.registrationEnd)}
                    </td>
                    <td className="px-3 py-2.5">
                      {range(audience.checkInStart, audience.checkInEnd)}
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
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          {campaign.status === 'open' && <Button variant="secondary" onClick={onCloseEarly}>{t('registrationCampaign.actions.close')}</Button>}
          {!campaign.hasRegistrations && campaign.status !== 'cancelled' && <Button variant="secondary" onClick={onCancel}>{t('registrationCampaign.actions.cancel')}</Button>}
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
  initial,
}: {
  onClose: () => void
  onSave: (body: CampaignSaveBody) => Promise<void>
  initial?: RegistrationCampaign
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const toInput = (value?: string) => value ? new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(value)).replace(' ', 'T') : ''
  const toOffset = (value: string) => `${value}:00+07:00`
  const [name, setName] = useState(initial?.name ?? '')
  const [registrationStart, setRegistrationStart] = useState(toInput(initial?.registrationStart))
  const [registrationEnd, setRegistrationEnd] = useState(toInput(initial?.registrationEnd))
  const [quota, setQuota] = useState(initial?.quota ?? 0)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [checkInInstructions, setCheckInInstructions] = useState(initial?.checkInInstructions ?? '')
  // Chỉ còn đúng một nhóm đối tượng "ALL" (xem ghi chú ở ALL_AUDIENCE_CODE) — đăng ký của
  // nhóm này luôn trùng với đăng ký của cả đợt, chỉ giờ nhận phòng là riêng.
  const [checkInStart, setCheckInStart] = useState(toInput(initial?.audiences[0]?.checkInStart))
  const [checkInEnd, setCheckInEnd] = useState(toInput(initial?.audiences[0]?.checkInEnd))
  const [scopeType, setScopeType] = useState<CampaignSaveBody['scopeType']>(initial?.scopeType ?? 'ALL_BUILDINGS')
  const [selectedBuildingIds, setSelectedBuildingIds] = useState<string[]>(initial?.selectedBuildingIds ?? [])
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  useEffect(() => {
    let active = true
    buildingApi.getAll({ page: 0, size: 100, status: 'active' }).then((result) => {
      if (active) setBuildings(result.content)
    }).catch(() => { if (active) setFormError(t('registrationCampaign.messages.buildingsError')) })
    return () => { active = false }
  }, [t])
  const submit = async () => {
    const complete = registrationStart && registrationEnd && checkInStart && checkInEnd
    if (!complete || (scopeType === 'SELECTED_BUILDINGS' && !selectedBuildingIds.length)) {
      setFormError(t('registrationCampaign.messages.invalidForm'))
      return
    }
    const validTime = registrationStart < registrationEnd &&
      checkInStart < checkInEnd && checkInEnd > registrationEnd
    if (!validTime) {
      setFormError(t('registrationCampaign.messages.invalidTime'))
      return
    }
    const body: CampaignSaveBody = {
      name: name.trim(),
      registrationStart: toOffset(registrationStart), registrationEnd: toOffset(registrationEnd),
      checkInInstructions, totalQuota: quota, scopeType,
      selectedBuildingIds: scopeType === 'SELECTED_BUILDINGS' ? selectedBuildingIds : [],
      audiences: [{
        audienceCode: ALL_AUDIENCE_CODE,
        registrationStart: toOffset(registrationStart), registrationEnd: toOffset(registrationEnd),
        checkInStart: toOffset(checkInStart), checkInEnd: toOffset(checkInEnd),
        quota,
      }], description,
    }
    setSaving(true)
    setFormError('')
    try { await onSave(body) }
    catch (cause) {
      const message = cause instanceof Error ? cause.message : t('registrationCampaign.messages.saveError')
      setFormError(message)
      notify(message, 'error')
    } finally { setSaving(false) }
  }
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <form
        className="border-app-border bg-surface flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <ModalHeader title={initial ? t('registrationCampaign.form.editTitle') : t('registrationCampaign.form.title')} onClose={onClose} />
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <h3 className="text-app text-sm font-semibold">
            {t('registrationCampaign.form.general')}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label={t('registrationCampaign.form.name')} required>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="form-input"
                  maxLength={255}
                  placeholder={t('registrationCampaign.form.namePlaceholder')}
                />
              </Field>
            </div>
            <Field label={t('registrationCampaign.table.fromDate')} required>
              <input required type="datetime-local" value={registrationStart} onChange={(event) => setRegistrationStart(event.target.value)} className="form-input" />
            </Field>
            <Field label={t('registrationCampaign.table.toDate')} required>
              <input required type="datetime-local" value={registrationEnd} onChange={(event) => setRegistrationEnd(event.target.value)} className="form-input" />
            </Field>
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
            <Field label={t('registrationCampaign.form.scope')} required>
              <Dropdown value={scopeType} onChange={(value) => setScopeType(value as CampaignSaveBody['scopeType'])} options={(['ALL_BUILDINGS', 'SELECTED_BUILDINGS'] as const).map((value) => ({ value, label: t(`registrationCampaign.scopes.${value}`) }))} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t('registrationCampaign.details.description')}>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={2}
                  className="form-input resize-none"
                />
              </Field>
            </div>
            {scopeType === 'SELECTED_BUILDINGS' && <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
              {buildings.map((building) => <label key={building.id} className="border-app-border flex items-center gap-2 rounded-lg border p-2">
                <input type="checkbox" checked={selectedBuildingIds.includes(building.id)} onChange={(event) => setSelectedBuildingIds((current) => event.target.checked ? [...current, building.id] : current.filter((id) => id !== building.id))} />
                <span>{building.name}</span>
              </label>)}
            </div>}
            <div className="sm:col-span-2">
              <Field label={t('registrationCampaign.form.checkInInstructions')}>
                <textarea value={checkInInstructions} onChange={(event) => setCheckInInstructions(event.target.value)} rows={2} className="form-input resize-none" />
              </Field>
            </div>
          </div>
          <h3 className="text-app text-sm font-semibold">{t('registrationCampaign.allocation')}</h3>
          <p className="text-app-muted -mt-2">{t('registrationCampaign.form.allocationNote')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('registrationCampaign.form.checkInStart')} required>
              <input required type="datetime-local" value={checkInStart} onChange={(event) => setCheckInStart(event.target.value)} className="form-input" />
            </Field>
            <Field label={t('registrationCampaign.form.checkInEnd')} required>
              <input required type="datetime-local" value={checkInEnd} onChange={(event) => setCheckInEnd(event.target.value)} className="form-input" />
            </Field>
          </div>
        </div>
        <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-t p-4">
          <p role="alert" className="text-danger min-w-0 flex-1">{formError}</p>
          <div className="flex shrink-0 gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={saving || !name || quota < 1}>
              {saving ? t('registrationCampaign.form.saving') : initial ? t('registrationCampaign.form.save') : t('registrationCampaign.create')}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
      <h2 className="text-app text-[18px] font-semibold">{title}</h2>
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
function IconButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => { event.stopPropagation(); onClick?.() }}
      title={label}
      aria-label={label}
      className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
    >
      {icon}
    </button>
  )
}
