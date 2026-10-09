import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  ConfirmDialog,
  Button,
  Dropdown,
  Pagination,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
} from '../../../common/components'
import type { BuildingRecord, RegistrationCampaign } from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import {
  registrationCampaignApi,
  type CampaignSaveBody,
  type CampaignStats,
  type QuotaUsage,
} from '../api/registration-campaign.api'
import { RegistrationCampaignTable } from '../components/RegistrationCampaignTable'
import { CAMPAIGN_STATUS_CLASS } from '../constants'
import { ALL_AUDIENCE_CODE, cohortLabel, cohortOptions } from '../utils/cohort'

const checkInRange = (campaign: RegistrationCampaign) => {
  const starts = campaign.audiences
    .map((item) => item.checkInStart)
    .filter(Boolean)
    .sort()
  const ends = campaign.audiences
    .map((item) => item.checkInEnd)
    .filter(Boolean)
    .sort()
  return starts.length && ends.length ? { start: starts[0], end: ends[ends.length - 1] } : null
}

export function RegistrationCampaignsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [campaigns, setCampaigns] = useState<RegistrationCampaign[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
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
    const timer = window.setTimeout(
      () => {
        setLoading(true)
        registrationCampaignApi
          .search({
            page: page - 1,
            size: pageSize,
            keyword: keyword.trim() || undefined,
            status: status === 'all' ? undefined : status.toUpperCase(),
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
          })
          .then((result) => {
            if (!active) return
            setCampaigns(result.content)
            setTotalItems(result.totalElements)
            setLoading(false)
          })
          .catch((cause: unknown) => {
            if (!active) return
            notify(
              cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
              'error',
            )
            setLoading(false)
          })
      },
      keyword ? 300 : 0,
    )
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [fromDate, keyword, notify, page, pageSize, refreshKey, status, toDate, t])
  useEffect(() => {
    const timer = window.setInterval(() => setRefreshKey((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const reload = () => setRefreshKey((value) => value + 1)
  const openDetails = async (campaign: RegistrationCampaign) => {
    try {
      setSelected(await registrationCampaignApi.details(campaign.id))
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
        'error',
      )
    }
  }
  // Thao tác đóng sớm / hủy đang chờ người dùng xác nhận trong ConfirmDialog.
  const [pendingChange, setPendingChange] = useState<{
    campaign: RegistrationCampaign
    action: 'close' | 'cancel'
  } | null>(null)
  const [changing, setChanging] = useState(false)
  const changeState = (campaign: RegistrationCampaign, action: 'close' | 'cancel') =>
    setPendingChange({ campaign, action })
  const confirmChangeState = async () => {
    if (!pendingChange) return
    const { campaign, action } = pendingChange
    setChanging(true)
    try {
      await registrationCampaignApi[action](campaign.id)
      setSelected(null)
      reload()
      notify(t('registrationCampaign.messages.updated'), 'success')
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
        'error',
      )
    } finally {
      setChanging(false)
      setPendingChange(null)
    }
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
      <ConfirmDialog
        open={pendingChange !== null}
        tone={pendingChange?.action === 'cancel' ? 'danger' : 'warning'}
        title={t(`registrationCampaign.confirmTitle.${pendingChange?.action ?? 'close'}`)}
        message={t(`registrationCampaign.confirm.${pendingChange?.action ?? 'close'}`)}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmChangeState}
        onCancel={() => setPendingChange(null)}
        loading={changing}
      />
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
        <SearchToolbar<{ status: string; fromDate: string; toDate: string }>
          className="border-app-border shrink-0 border-b p-3"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('registrationCampaign.filters.search')}
          filters={{ status, fromDate, toDate }}
          defaultFilters={{ status: 'all', fromDate: '', toDate: '' }}
          onApply={(next) => {
            setStatus(next.status)
            setFromDate(next.fromDate)
            setToDate(next.toDate)
            setPage(1)
          }}
          activeChips={[
            ...(status !== 'all'
              ? [{ key: 'status' as const, label: t(`registrationCampaign.status.${status}`) }]
              : []),
            ...(fromDate
              ? [
                  {
                    key: 'fromDate' as const,
                    label: `${t('registrationCampaign.filters.fromDate')} ${fromDate}`,
                  },
                ]
              : []),
            ...(toDate
              ? [
                  {
                    key: 'toDate' as const,
                    label: `${t('registrationCampaign.filters.toDate')} ${toDate}`,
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
                  { value: 'all', label: t('registrationCampaign.filters.allStatuses') },
                  ...(['open', 'upcoming', 'closed', 'cancelled'] as const).map((value) => ({
                    value,
                    label: t(`registrationCampaign.status.${value}`),
                  })),
                ]}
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

        {loading && tab === 'timeline' && (
          <div className="text-app-muted p-3">{t('registrationCampaign.loading')}</div>
        )}
        {tab === 'list' ? (
          <RegistrationCampaignTable
            campaigns={campaigns}
            loading={loading}
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            locale={locale}
            formatDateTime={formatDateTime}
            onView={(item) => void openDetails(item)}
            onEdit={setEditing}
            onChangeState={(item, action) => void changeState(item, action)}
          />
        ) : (
          <>
            <TimelineView
              campaigns={campaigns}
              locale={locale}
              formatDateTime={formatDateTime}
              onView={(item) => void openDetails(item)}
            />
            <div className="border-app-border shrink-0 border-t p-3">
              <Pagination
                currentPage={page}
                totalItems={totalItems}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={setPageSize}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selected && (
        <DetailsModal
          campaign={selected}
          locale={locale}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditing(selected)
            setSelected(null)
          }}
          onCloseEarly={() => void changeState(selected, 'close')}
          onCancel={() => void changeState(selected, 'cancel')}
        />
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
      {editing && (
        <CreateCampaignModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            await registrationCampaignApi.update(editing.id, { ...body, version: editing.version })
            setEditing(null)
            reload()
            notify(t('registrationCampaign.messages.updated'), 'success')
          }}
        />
      )}
    </div>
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
                            {checkIn
                              ? `${formatDateTime(checkIn.start)} – ${formatDateTime(checkIn.end)}`
                              : '—'}
                          </td>
                          <td data-column="status" className="px-3 py-2.5">
                            <span className={`${CAMPAIGN_STATUS_CLASS[item.status]} status-badge`}>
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
  const [stats, setStats] = useState<CampaignStats | null>(null)
  useEffect(() => {
    let active = true
    registrationCampaignApi
      .stats(campaign.id)
      .then((result) => active && setStats(result))
      .catch(() => active && setStats(null))
    return () => {
      active = false
    }
  }, [campaign.id])
  const cohortUsage = (code: string) => stats?.cohorts.find((item) => item.cohort === code)?.usage
  const usageText = (usage?: QuotaUsage) =>
    usage
      ? `${usage.used.toLocaleString(locale)}${usage.pending ? ` (${t('registrationCampaign.stats.pending', { count: usage.pending })})` : ''}`
      : '—'
  const percentage = campaign.quota
    ? Math.min(100, Math.round((campaign.registered / campaign.quota) * 100))
    : 0
  const dateTime = (value: string) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      : '—'
  const range = (start: string, end: string) => `${dateTime(start)} – ${dateTime(end)}`
  const scope =
    campaign.scopeType === 'SELECTED_BUILDINGS'
      ? `${t('registrationCampaign.scopes.SELECTED_BUILDINGS')}: ${
          campaign.buildingQuotas?.length
            ? campaign.buildingQuotas
                .map((item) => `${item.buildingName} (${item.quota.toLocaleString(locale)})`)
                .join(', ')
            : (campaign.selectedBuildingIds?.length ?? 0)
        }`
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
                <span className={`${CAMPAIGN_STATUS_CLASS[campaign.status]} status-badge`}>
                  {t(`registrationCampaign.status.${campaign.status}`)}
                </span>
              </div>
              <p className="text-app mt-1 font-semibold">{campaign.name}</p>
            </div>
            {campaign.status === 'upcoming' && !campaign.hasRegistrations && (
              <Button variant="secondary" onClick={onEdit}>
                <span className="flex items-center gap-2">
                  <Pencil size={15} /> {t('common.edit')}
                </span>
              </Button>
            )}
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
                  <th className="px-3 py-2 font-semibold">{t('registrationCampaign.stats.used')}</th>
                  <th className="px-3 py-2 font-semibold">
                    {t('registrationCampaign.stats.remaining')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {campaign.audiences.map((audience, index) => {
                  const usage = cohortUsage(audience.code ?? audience.id)
                  return (
                    <tr key={audience.id}>
                      <td data-column="index" className="px-3 py-2.5">
                        {index + 1}
                      </td>
                      <td className="px-3 py-2.5">{cohortLabel(audience.code ?? audience.id, t)}</td>
                      <td className="px-3 py-2.5">
                        {range(audience.registrationStart, audience.registrationEnd)}
                      </td>
                      <td className="px-3 py-2.5">
                        {range(audience.checkInStart, audience.checkInEnd)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {audience.quota.toLocaleString(locale)}
                      </td>
                      <td className="px-3 py-2.5 text-center">{usageText(usage)}</td>
                      <td className="px-3 py-2.5 text-center font-semibold">
                        {usage?.remaining?.toLocaleString(locale) ?? '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {stats && stats.buildings.length > 0 && (
            <>
              <h3 className="text-app mt-5 mb-2 text-sm font-semibold">
                {t('registrationCampaign.stats.buildings')}
              </h3>
              <div className="app-scrollbar overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead className="table-head text-app-muted">
                    <tr>
                      {['building', 'quota', 'used', 'remaining', 'freeBeds', 'floors'].map(
                        (key) => (
                          <th key={key} className="px-3 py-2 font-semibold">
                            {t(`registrationCampaign.stats.${key}`)}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {stats.buildings.map((building) => (
                      <tr key={building.buildingId}>
                        <td className="px-3 py-2.5 font-semibold">{building.buildingName}</td>
                        <td className="px-3 py-2.5 text-center">
                          {building.usage.quota?.toLocaleString(locale) ??
                            t('registrationCampaign.stats.noLimit')}
                        </td>
                        <td className="px-3 py-2.5 text-center">{usageText(building.usage)}</td>
                        <td className="px-3 py-2.5 text-center font-semibold">
                          {building.usage.remaining?.toLocaleString(locale) ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {building.freeBeds.toLocaleString(locale)}
                        </td>
                        <td className="text-app-muted px-3 py-2.5">
                          {building.floors
                            .map(
                              (floor) =>
                                `${floor.floorName}: ${t(`facilities.floors.gender.${floor.gender ?? 'none'}`)} · ${floor.freeBeds}`,
                            )
                            .join(' | ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          {campaign.status === 'open' && (
            <Button variant="secondary" onClick={onCloseEarly}>
              {t('registrationCampaign.actions.close')}
            </Button>
          )}
          {!campaign.hasRegistrations && campaign.status !== 'cancelled' && (
            <Button variant="secondary" onClick={onCancel}>
              {t('registrationCampaign.actions.cancel')}
            </Button>
          )}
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
  const toInput = (value?: string) =>
    value
      ? new Intl.DateTimeFormat('sv-SE', {
          timeZone: 'Asia/Ho_Chi_Minh',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
          .format(new Date(value))
          .replace(' ', 'T')
      : ''
  const toOffset = (value: string) => `${value}:00+07:00`
  const [name, setName] = useState(initial?.name ?? '')
  const [registrationStart, setRegistrationStart] = useState(toInput(initial?.registrationStart))
  const [registrationEnd, setRegistrationEnd] = useState(toInput(initial?.registrationEnd))
  const [quota, setQuota] = useState(initial?.quota ?? 0)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [checkInInstructions, setCheckInInstructions] = useState(initial?.checkInInstructions ?? '')
  // Mỗi dòng là 1 khóa (năm học nhập học) được đăng ký, có khung giờ đăng ký/nhận phòng và chỉ tiêu
  // riêng; hoặc 1 dòng "ALL" cho mọi khóa.
  type AudienceDraft = {
    code: string
    registrationStart: string
    registrationEnd: string
    checkInStart: string
    checkInEnd: string
    quota: number
  }
  const [audiences, setAudiences] = useState<AudienceDraft[]>(() =>
    initial?.audiences.length
      ? initial.audiences.map((audience) => ({
          code: audience.code ?? audience.id,
          registrationStart: toInput(audience.registrationStart),
          registrationEnd: toInput(audience.registrationEnd),
          checkInStart: toInput(audience.checkInStart),
          checkInEnd: toInput(audience.checkInEnd),
          quota: audience.quota,
        }))
      : [
          {
            code: cohortOptions()[0].code,
            registrationStart: '',
            registrationEnd: '',
            checkInStart: '',
            checkInEnd: '',
            quota: 0,
          },
        ],
  )
  const updateAudience = (index: number, patch: Partial<AudienceDraft>) =>
    setAudiences((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    )
  const [scopeType, setScopeType] = useState<CampaignSaveBody['scopeType']>(
    initial?.scopeType ?? 'ALL_BUILDINGS',
  )
  // Chỉ tiêu theo tòa (phạm vi SELECTED_BUILDINGS): buildingId → số chỗ
  const [buildingQuotas, setBuildingQuotas] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      (initial?.buildingQuotas?.length
        ? initial.buildingQuotas.map((item) => [item.buildingId, item.quota])
        : (initial?.selectedBuildingIds ?? []).map((id) => [id, initial?.quota ?? 0])) as Array<
        [string, number]
      >,
    ),
  )
  const selectedBuildingIds = Object.keys(buildingQuotas)
  const cohortChoices = [
    ...cohortOptions(),
    // Giữ được khóa cũ hơn đang có trong đợt khi sửa
    ...audiences
      .filter((item) => item.code !== ALL_AUDIENCE_CODE && !cohortOptions().some((option) => option.code === item.code))
      .map((item) => ({ code: item.code, yearOfStudy: 0 })),
  ]
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  useEffect(() => {
    let active = true
    buildingApi
      .getAll({ page: 0, size: 100, status: 'active' })
      .then((result) => {
        if (active) setBuildings(result.content)
      })
      .catch(() => {
        if (active) setFormError(t('registrationCampaign.messages.buildingsError'))
      })
    return () => {
      active = false
    }
  }, [t])
  const submit = async () => {
    const audiencesComplete = audiences.every(
      (item) =>
        item.code &&
        item.registrationStart &&
        item.registrationEnd &&
        item.checkInStart &&
        item.checkInEnd &&
        item.quota >= 1,
    )
    if (
      !registrationStart ||
      !registrationEnd ||
      !audiences.length ||
      !audiencesComplete ||
      (scopeType === 'SELECTED_BUILDINGS' && !selectedBuildingIds.length)
    ) {
      setFormError(t('registrationCampaign.messages.invalidForm'))
      return
    }
    const codes = audiences.map((item) => item.code)
    if (new Set(codes).size !== codes.length) {
      setFormError(t('registrationCampaign.messages.duplicateCohort'))
      return
    }
    if (codes.includes(ALL_AUDIENCE_CODE) && codes.length > 1) {
      setFormError(t('registrationCampaign.messages.allCohortAlone'))
      return
    }
    const validTime =
      registrationStart < registrationEnd &&
      audiences.every(
        (item) =>
          item.registrationStart >= registrationStart &&
          item.registrationEnd <= registrationEnd &&
          item.registrationStart < item.registrationEnd &&
          item.checkInStart < item.checkInEnd &&
          item.checkInEnd > item.registrationEnd,
      )
    if (!validTime) {
      setFormError(t('registrationCampaign.messages.invalidTime'))
      return
    }
    if (audiences.some((item) => item.quota > quota)) {
      setFormError(t('registrationCampaign.messages.cohortQuotaTooLarge'))
      return
    }
    if (scopeType === 'SELECTED_BUILDINGS') {
      const quotas = Object.values(buildingQuotas)
      if (quotas.some((value) => !value || value < 1)) {
        setFormError(t('registrationCampaign.messages.invalidBuildingQuota'))
        return
      }
      if (quotas.reduce((sum, value) => sum + value, 0) < quota) {
        setFormError(t('registrationCampaign.messages.buildingQuotaTooSmall'))
        return
      }
    }
    const body: CampaignSaveBody = {
      name: name.trim(),
      registrationStart: toOffset(registrationStart),
      registrationEnd: toOffset(registrationEnd),
      checkInInstructions,
      totalQuota: quota,
      scopeType,
      selectedBuildingIds: scopeType === 'SELECTED_BUILDINGS' ? selectedBuildingIds : [],
      buildingQuotas:
        scopeType === 'SELECTED_BUILDINGS'
          ? Object.entries(buildingQuotas).map(([buildingId, value]) => ({ buildingId, quota: value }))
          : [],
      audiences: audiences.map((item) => ({
        audienceCode: item.code,
        registrationStart: toOffset(item.registrationStart),
        registrationEnd: toOffset(item.registrationEnd),
        checkInStart: toOffset(item.checkInStart),
        checkInEnd: toOffset(item.checkInEnd),
        quota: item.quota,
      })),
      description,
    }
    setSaving(true)
    setFormError('')
    try {
      await onSave(body)
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.saveError')
      setFormError(message)
      notify(message, 'error')
    } finally {
      setSaving(false)
    }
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
        <ModalHeader
          title={
            initial
              ? t('registrationCampaign.form.editTitle')
              : t('registrationCampaign.form.title')
          }
          onClose={onClose}
        />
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
              <input
                required
                type="datetime-local"
                value={registrationStart}
                onChange={(event) => setRegistrationStart(event.target.value)}
                className="form-input"
              />
            </Field>
            <Field label={t('registrationCampaign.table.toDate')} required>
              <input
                required
                type="datetime-local"
                value={registrationEnd}
                onChange={(event) => setRegistrationEnd(event.target.value)}
                className="form-input"
              />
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
              <Dropdown
                value={scopeType}
                onChange={(value) => setScopeType(value as CampaignSaveBody['scopeType'])}
                options={(['ALL_BUILDINGS', 'SELECTED_BUILDINGS'] as const).map((value) => ({
                  value,
                  label: t(`registrationCampaign.scopes.${value}`),
                }))}
              />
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
            {scopeType === 'SELECTED_BUILDINGS' && (
              <div className="sm:col-span-2">
                <p className="text-app-muted mb-2">{t('registrationCampaign.form.buildingQuotaHint')}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {buildings.map((building) => {
                    const checked = building.id in buildingQuotas
                    return (
                      <div
                        key={building.id}
                        className="border-app-border flex items-center gap-2 rounded-lg border p-2"
                      >
                        <label className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              setBuildingQuotas((current) => {
                                const next = { ...current }
                                if (event.target.checked) next[building.id] = 0
                                else delete next[building.id]
                                return next
                              })
                            }
                          />
                          <span className="min-w-0 truncate">
                            {building.name}
                            {building.genderSummary && (
                              <span className="text-app-muted">
                                {' '}
                                · {t(`registrationCampaign.form.buildingGender.${building.genderSummary}`)}
                              </span>
                            )}
                          </span>
                        </label>
                        {checked && (
                          <input
                            type="number"
                            min={1}
                            value={buildingQuotas[building.id] || ''}
                            onChange={(event) =>
                              setBuildingQuotas((current) => ({
                                ...current,
                                [building.id]: Number(event.target.value),
                              }))
                            }
                            placeholder={t('registrationCampaign.form.buildingQuota')}
                            aria-label={`${t('registrationCampaign.form.buildingQuota')} ${building.name}`}
                            className="form-input w-24"
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="sm:col-span-2">
              <Field label={t('registrationCampaign.form.checkInInstructions')}>
                <textarea
                  value={checkInInstructions}
                  onChange={(event) => setCheckInInstructions(event.target.value)}
                  rows={2}
                  className="form-input resize-none"
                />
              </Field>
            </div>
          </div>
          <h3 className="text-app text-sm font-semibold">{t('registrationCampaign.allocation')}</h3>
          <p className="text-app-muted -mt-2">{t('registrationCampaign.form.cohortNote')}</p>
          <div className="space-y-3">
            {audiences.map((audience, index) => (
              <div key={index} className="border-app-border space-y-3 rounded-lg border p-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Field label={t('registrationCampaign.form.cohort')} required>
                      <Dropdown
                        value={audience.code}
                        onChange={(value) => updateAudience(index, { code: value })}
                        options={[
                          ...cohortChoices.map((option) => ({
                            value: option.code,
                            label: cohortLabel(option.code, t),
                          })),
                          { value: ALL_AUDIENCE_CODE, label: cohortLabel(ALL_AUDIENCE_CODE, t) },
                        ]}
                      />
                    </Field>
                  </div>
                  <div className="w-32">
                    <Field label={t('registrationCampaign.form.cohortQuota')} required>
                      <input
                        required
                        min={1}
                        type="number"
                        value={audience.quota || ''}
                        onChange={(event) => updateAudience(index, { quota: Number(event.target.value) })}
                        className="form-input"
                      />
                    </Field>
                  </div>
                  {audiences.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setAudiences((current) => current.filter((_, i) => i !== index))}
                      aria-label={t('common.delete')}
                      className="text-danger interactive-muted grid h-10 w-10 place-items-center rounded-lg"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t('registrationCampaign.form.cohortRegistrationStart')} required>
                    <input
                      required
                      type="datetime-local"
                      value={audience.registrationStart}
                      onChange={(event) => updateAudience(index, { registrationStart: event.target.value })}
                      className="form-input"
                    />
                  </Field>
                  <Field label={t('registrationCampaign.form.cohortRegistrationEnd')} required>
                    <input
                      required
                      type="datetime-local"
                      value={audience.registrationEnd}
                      onChange={(event) => updateAudience(index, { registrationEnd: event.target.value })}
                      className="form-input"
                    />
                  </Field>
                  <Field label={t('registrationCampaign.form.checkInStart')} required>
                    <input
                      required
                      type="datetime-local"
                      value={audience.checkInStart}
                      onChange={(event) => updateAudience(index, { checkInStart: event.target.value })}
                      className="form-input"
                    />
                  </Field>
                  <Field label={t('registrationCampaign.form.checkInEnd')} required>
                    <input
                      required
                      type="datetime-local"
                      value={audience.checkInEnd}
                      onChange={(event) => updateAudience(index, { checkInEnd: event.target.value })}
                      className="form-input"
                    />
                  </Field>
                </div>
              </div>
            ))}
            {!audiences.some((item) => item.code === ALL_AUDIENCE_CODE) && (
              <button
                type="button"
                onClick={() => {
                  const used = new Set(audiences.map((item) => item.code))
                  const next = cohortChoices.find((option) => !used.has(option.code))
                  setAudiences((current) => [
                    ...current,
                    {
                      code: next?.code ?? cohortChoices[0].code,
                      registrationStart,
                      registrationEnd,
                      checkInStart: current[current.length - 1]?.checkInStart ?? '',
                      checkInEnd: current[current.length - 1]?.checkInEnd ?? '',
                      quota: 0,
                    },
                  ])
                }}
                className="border-primary text-primary interactive-muted flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 font-semibold"
              >
                <Plus size={15} /> {t('registrationCampaign.form.addCohort')}
              </button>
            )}
          </div>
        </div>
        <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-t p-4">
          <p role="alert" className="text-danger min-w-0 flex-1">
            {formError}
          </p>
          <div className="flex shrink-0 gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={saving || !name || quota < 1}>
              {saving
                ? t('registrationCampaign.form.saving')
                : initial
                  ? t('registrationCampaign.form.save')
                  : t('registrationCampaign.create')}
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
function IconButton({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onClick?.()
      }}
      title={label}
      aria-label={label}
      className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
    >
      {icon}
    </button>
  )
}
