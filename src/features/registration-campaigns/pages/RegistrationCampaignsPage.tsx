import { TabButton } from '../../../common/components/Tabs'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useAppStore } from '../../../app/store'
import {
  Button,
  ConfirmDialog,
  DatePicker,
  DateTimePicker,
  Dropdown,
  PageSkeleton,
  Pagination,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
  Skeleton,
  SkeletonList,
  SkeletonPageHeader,
  SkeletonTablePanel,
  StayTermDropdown,
  RefreshButton,
} from '../../../common/components'
import type {
  BuildingRecord,
  DataTableSort,
  RegistrationCampaign,
  StayTerm,
} from '../../../common/types'
import { stayTermApi } from '../../stay-terms/api/stay-term.api'
import { sortQuery } from '../../../common/utils/search-body'
import { buildingApi } from '../../buildings/api/building.api'
import {
  registrationCampaignApi,
  type CampaignSaveBody,
  type CampaignStats,
  type NextCampaignSuggestion,
  type QuotaUsage,
} from '../api/registration-campaign.api'
import { RegistrationCampaignTable } from '../components/RegistrationCampaignTable'
// Tạm ẩn nút "Cấu hình thời gian thông báo": muốn hiện lại thì bỏ ghi chú 4 chỗ có CampaignReminderSettings / showReminders.
// import { CampaignReminderSettings } from '../components/CampaignReminderSettings'
import { CAMPAIGN_STATUS_CLASS } from '../constants'
import { useCampaignFreeBeds } from '../hooks/useCampaignFreeBeds'
import { ALL_AUDIENCE_CODE, cohortLabel, cohortOptions } from '../utils/cohort'
import { resolveQuota, type BuildingQuotaDraft } from '../utils/quota'
import { formatDateTime } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'
import {
  addDaysYmd,
  formatMonths,
  formatYmd,
  monthsInclusive,
} from '../../../common/utils/stayTerm'

/** "01/09/2026 – 31/01/2027 · 5 tháng"; "—" với đợt cũ không có kỳ lưu trú. */
const stayTermText = (
  campaign: Pick<RegistrationCampaign, 'stayStartDate' | 'stayEndDate' | 'stayMonths'>,
  monthsLabel: (count: string) => string,
  locale: string,
) =>
  campaign.stayStartDate && campaign.stayEndDate
    ? `${formatYmd(campaign.stayStartDate)} – ${formatYmd(campaign.stayEndDate)} · ${monthsLabel(
        formatMonths(campaign.stayMonths, locale),
      )}`
    : '—'

const STAY_STATUS_CLASS: Record<string, string> = {
  NOT_STARTED: 'soft-warning',
  IN_TERM: 'soft-success',
  ENDED: 'bg-surface-muted text-app-muted',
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
  const [searchParams, setSearchParams] = useSearchParams()
  // Trang Kỳ lưu trú dẫn tới đây bằng ?stayTerm=<id>: hiện đủ các đợt của kỳ đó.
  const linkedStayTerm = searchParams.get('stayTerm') ?? ''
  const [stayTerm, setStayTerm] = useState(linkedStayTerm)
  // Vào thẳng màn hình: lọc đợt đang mở của kỳ đang diễn ra; không có kỳ nào đang diễn ra thì xem mọi kỳ.
  const stayTerms = useStayTermFilter((defaultId, terms) => {
    if (linkedStayTerm) return
    const current = terms.find((term) => term.id === defaultId && term.status === 'IN_TERM')
    setStayTerm(current?.id ?? '')
  })
  const changeStayTerm = (value: string) => {
    setStayTerm(value)
    setPage(1)
    if (!linkedStayTerm) return
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('stayTerm')
        return next
      },
      { replace: true },
    )
  }
  const [status, setStatus] = useState(linkedStayTerm ? 'all' : 'open')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [selected, setSelected] = useState<RegistrationCampaign | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  // const [showReminders, setShowReminders] = useState(false)
  const [editing, setEditing] = useState<RegistrationCampaign | null>(null)
  // "Tạo đợt kỳ sau": form tạo đợt điền sẵn tham số gợi ý của đợt nguồn.
  const [nextPrefill, setNextPrefill] = useState<NextCampaignSuggestion | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const openNextTerm = async (campaignId: string) => {
    try {
      setSelected(null)
      setNextPrefill(await registrationCampaignApi.nextSuggestion(campaignId))
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
        'error',
      )
    }
  }
  // Đi từ thông báo nhắc / thẻ bảng điều khiển: ?nextOf=<id> mở ngay form tạo đợt kỳ sau.
  const nextOf = searchParams.get('nextOf')
  useEffect(() => {
    if (!nextOf) return
    // Bỏ ?nextOf sau khi tải xong (bỏ trước thì effect bị huỷ do nextOf đổi).
    const clearParam = () =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('nextOf')
          return next
        },
        { replace: true },
      )
    let active = true
    registrationCampaignApi
      .nextSuggestion(nextOf)
      .then((result) => {
        if (!active) return
        setNextPrefill(result)
        clearParam()
      })
      .catch((cause: unknown) => {
        if (!active) return
        clearParam()
        notify(
          cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
          'error',
        )
      })
    return () => {
      active = false
    }
  }, [nextOf, notify, setSearchParams, t])

  useReportExportSource('registration-campaigns.list', (page) =>
    registrationCampaignApi.search({
      page,
      size: 100,
      keyword: keyword.trim() || undefined,
      status: status === 'all' ? undefined : status.toUpperCase(),
      stayTermId: stayTerm || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }),
  )

  const filterReady = stayTerms.ready
  useEffect(() => {
    // Chờ biết kỳ chọn sẵn rồi mới tải, để không tải mọi kỳ rồi tải lại.
    if (!filterReady) return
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
            stayTermId: stayTerm || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            ...sortQuery(sort),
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
  }, [
    filterReady,
    fromDate,
    keyword,
    notify,
    page,
    pageSize,
    refreshKey,
    sort,
    status,
    stayTerm,
    toDate,
    t,
  ])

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
  // Thao tác đóng sớm / xóa đang chờ người dùng xác nhận trong ConfirmDialog.
  const [pendingChange, setPendingChange] = useState<{
    campaign: RegistrationCampaign
    action: 'close' | 'remove'
  } | null>(null)
  const [changing, setChanging] = useState(false)
  const changeState = (campaign: RegistrationCampaign, action: 'close' | 'remove') =>
    setPendingChange({ campaign, action })
  const confirmChangeState = async () => {
    if (!pendingChange) return
    const { campaign, action } = pendingChange
    setChanging(true)
    try {
      await registrationCampaignApi[action](campaign.id)
      // Xóa dòng cuối cùng của trang thì lùi một trang để không hiện trang trống.
      if (action === 'remove' && campaigns.length === 1 && page > 1) setPage(page - 1)
      notify(
        t(`registrationCampaign.messages.${action === 'remove' ? 'removed' : 'updated'}`),
        'success',
      )
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.loadError'),
        'error',
      )
    } finally {
      // Lỗi cũng tải lại: thường do vừa có sinh viên đăng ký hoặc người khác đã xóa đợt.
      setSelected(null)
      reload()
      setChanging(false)
      setPendingChange(null)
    }
  }

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('registrationCampaign.title')} actions={['w-36', 'w-28']} />
        <div className="border-app-border flex shrink-0 gap-5 border-b py-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
        <SkeletonTablePanel toolbar columns={8} className="min-h-[560px] flex-1 xl:min-h-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <ConfirmDialog
        open={pendingChange !== null}
        tone={pendingChange?.action === 'remove' ? 'danger' : 'warning'}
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
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowCreate(true)}>
            <span className="flex items-center gap-2">
              <Plus size={16} /> {t('registrationCampaign.create')}
            </span>
          </Button>
          {tab === 'list' && (
            <ExportButton tableId="registration-campaigns.list" disabled={loading} />
          )}
          <RefreshButton onClick={reload} loading={loading} />
        </div>
      </header>

      <div role="tablist" className="border-app-border flex shrink-0 border-b">
        {(['list', 'timeline'] as const).map((item) => (
          <TabButton key={item} type="button" onClick={() => setTab(item)} active={tab === item}>
            {t(`registrationCampaign.tabs.${item}`)}
          </TabButton>
        ))}
      </div>

      <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <SearchToolbar<{ status: string; fromDate: string; toDate: string }>
          inline
          // Nhiều ô lọc: màn hẹp thì xuống dòng thay vì tràn ngang.
          className="border-app-border shrink-0 border-b p-3 [&_form]:flex-wrap"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('registrationCampaign.filters.search')}
          // actions={
          //   <Button variant="secondary" onClick={() => setShowReminders(true)}>
          //     {t('registrationCampaign.reminderSettings.open')}
          //   </Button>
          // }
          hideActiveChips
          filters={{ status, fromDate, toDate }}
          defaultFilters={{ status: 'open', fromDate: '', toDate: '' }}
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
                  ...(['open', 'upcoming', 'closed'] as const).map((value) => ({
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
              <StayTermDropdown filter={stayTerms} value={stayTerm} onChange={changeStayTerm} />
            </>
          )}
        />

        {loading && tab === 'timeline' && <SkeletonList items={4} className="m-3 border-0" />}
        {tab === 'list' ? (
          <RegistrationCampaignTable
            campaigns={campaigns}
            loading={loading}
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setPage(1)
            }}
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

      {/* {showReminders && <CampaignReminderSettings onClose={() => setShowReminders(false)} />} */}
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
          onRemove={() => void changeState(selected, 'remove')}
          onCreateNext={() => void openNextTerm(selected.id)}
        />
      )}
      {nextPrefill && (
        <CreateCampaignModal
          prefill={nextPrefill}
          onClose={() => setNextPrefill(null)}
          onSave={async (body) => {
            await registrationCampaignApi.create(body)
            setNextPrefill(null)
            setPage(1)
            reload()
            notify(t('registrationCampaign.messages.created'), 'success')
          }}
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
                      'stayTerm',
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
                      return (
                        <tr key={item.id} className="cursor-pointer" onClick={() => onView(item)}>
                          <td data-column="index" className="text-app-muted px-3 py-2.5">
                            {index + 1}
                          </td>
                          <td className="text-app px-3 py-2.5">
                            {item.name}
                            <p className="text-app-muted">{item.code}</p>
                          </td>
                          <td className="text-app px-3 py-2.5 text-center">
                            {formatDateTime(item.registrationStart)} –{' '}
                            {formatDateTime(item.registrationEnd)}
                          </td>
                          <td className="text-app px-3 py-2.5 text-right">
                            {item.quota.toLocaleString(locale)}
                          </td>
                          <td className="text-app px-3 py-2.5 text-right">
                            {item.registered.toLocaleString(locale)}
                          </td>
                          <td className="text-app px-3 py-2.5">
                            {stayTermText(
                              item,
                              (count) => t('registrationCampaign.stayTerm.months', { count }),
                              locale,
                            )}
                          </td>
                          <td data-column="status" className="px-3 py-2.5 text-center">
                            <span className={`${CAMPAIGN_STATUS_CLASS[item.status]} status-badge`}>
                              {t(`registrationCampaign.status.${item.status}`)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">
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
  onRemove,
  onCreateNext,
}: {
  campaign: RegistrationCampaign
  locale: string
  onClose: () => void
  onEdit: () => void
  onCloseEarly: () => void
  onRemove: () => void
  onCreateNext: () => void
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
  const dateTime = (value: string) => (value ? formatDateTime(new Date(value)) : '—')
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
            {campaign.stayStartDate && (
              <Button variant="secondary" onClick={onCreateNext}>
                <span className="flex items-center gap-2">
                  <Plus size={15} /> {t('registrationCampaign.stayTerm.createNext')}
                </span>
              </Button>
            )}
            {(campaign.status === 'upcoming' || campaign.status === 'open') &&
              !campaign.hasRegistrations && (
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
              <div>
                <Detail
                  label={t('registrationCampaign.stayTerm.label')}
                  value={`${campaign.stayTermName ? `${campaign.stayTermName} · ` : ''}${stayTermText(
                    campaign,
                    (count) => t('registrationCampaign.stayTerm.months', { count }),
                    locale,
                  )}`}
                />
                {campaign.stayStatus && (
                  <span
                    className={`${STAY_STATUS_CLASS[campaign.stayStatus] ?? ''} status-badge mt-1 inline-block`}
                  >
                    {t(`registrationCampaign.stayTerm.status.${campaign.stayStatus}`)}
                  </span>
                )}
              </div>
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
                  {['index', 'audience', 'registrationTime', 'quota'].map((key) => (
                    <th key={key} className="px-3 py-2 font-semibold">
                      {t(`registrationCampaign.table.${key}`)}
                    </th>
                  ))}
                  <th className="px-3 py-2 font-semibold">
                    {t('registrationCampaign.stats.used')}
                  </th>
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
                      <td className="px-3 py-2.5">
                        {cohortLabel(audience.code ?? audience.id, t)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {range(audience.registrationStart, audience.registrationEnd)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {audience.quota.toLocaleString(locale)}
                      </td>
                      <td className="px-3 py-2.5 text-right">{usageText(usage)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">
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
                        <td className="px-3 py-2.5 text-right">
                          {building.usage.quota?.toLocaleString(locale) ??
                            t('registrationCampaign.stats.noLimit')}
                        </td>
                        <td className="px-3 py-2.5 text-right">{usageText(building.usage)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold">
                          {building.usage.remaining?.toLocaleString(locale) ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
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
          {!campaign.hasRegistrations && (
            <Button variant="secondary" onClick={onRemove}>
              {t('registrationCampaign.actions.remove')}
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
  initial: initialCampaign,
  prefill,
}: {
  onClose: () => void
  onSave: (body: CampaignSaveBody) => Promise<void>
  initial?: RegistrationCampaign
  /** Tạo đợt kỳ sau: điền sẵn tham số gợi ý (vẫn là tạo mới). */
  prefill?: NextCampaignSuggestion
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  // Gợi ý đợt kỳ sau dùng cùng dạng dữ liệu với đợt đang sửa để khởi tạo form.
  const suggestion = prefill?.suggestion
  const initial: RegistrationCampaign | undefined =
    initialCampaign ??
    (suggestion
      ? {
          id: '',
          code: '',
          name: suggestion.name,
          registrationStart: suggestion.registrationStart,
          registrationEnd: suggestion.registrationEnd,
          quota: suggestion.totalQuota,
          registered: 0,
          status: 'upcoming',
          description: suggestion.description ?? '',
          createdBy: '',
          createdAt: '',
          checkInInstructions: suggestion.checkInInstructions ?? '',
          scopeType: suggestion.scopeType,
          selectedBuildingIds: suggestion.selectedBuildingIds,
          buildingQuotas: suggestion.buildingQuotas.map((item) => ({ ...item, buildingName: '' })),
          stayStartDate: suggestion.stayStartDate,
          stayEndDate: suggestion.stayEndDate,
          stayTermId: suggestion.stayTermId,
          audiences: suggestion.audiences.map((audience) => ({
            id: audience.audienceCode,
            code: audience.audienceCode,
            name: audience.audienceCode,
            registrationStart: audience.registrationStart,
            registrationEnd: audience.registrationEnd,
            checkInStart: '',
            checkInEnd: '',
            quota: audience.quota,
          })),
        }
      : undefined)
  const isEdit = Boolean(initialCampaign)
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
  // Thời điểm hiện tại (giờ VN, tới phút) — mốc nhỏ nhất cho ngày bắt đầu
  const nowInput = toInput(new Date().toISOString())
  const [name, setName] = useState(initial?.name ?? '')
  const [registrationStart, setRegistrationStart] = useState(toInput(initial?.registrationStart))
  const [registrationEnd, setRegistrationEnd] = useState(toInput(initial?.registrationEnd))
  // null = chưa chỉnh tay: tự lấy số giường còn trống của phạm vi. Đợt đang sửa / đợt gợi ý giữ chỉ tiêu đã có.
  const [quota, setQuota] = useState<number | null>(initial?.quota ?? null)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [checkInInstructions, setCheckInInstructions] = useState(initial?.checkInInstructions ?? '')
  // Đợt thuộc một kỳ lưu trú: ngày bắt đầu ở nằm trong kỳ (mặc định đầu kỳ), ngày kết thúc = cuối kỳ.
  // Số tháng N do hệ thống tính (ngày kết thúc kỳ tính là ngày ở).
  const [stayTerms, setStayTerms] = useState<StayTerm[] | null>(null)
  const [stayTermId, setStayTermId] = useState(initial?.stayTermId ?? '')
  const [stayStartDate, setStayStartDate] = useState(initial?.stayStartDate ?? '')
  const selectedTerm = stayTerms?.find((term) => term.id === stayTermId) ?? null
  const stayEndDate = selectedTerm?.endDate ?? initial?.stayEndDate ?? ''
  const chooseTerm = (id: string) => {
    setStayTermId(id)
    const term = stayTerms?.find((item) => item.id === id)
    if (term && (!stayStartDate || stayStartDate < term.startDate || stayStartDate > term.endDate))
      setStayStartDate(term.startDate)
  }
  const stayMonths =
    stayStartDate && stayEndDate ? monthsInclusive(stayStartDate, stayEndDate) : null
  // Mỗi dòng là 1 khóa (năm học nhập học) được đăng ký, có chỉ tiêu riêng; hoặc 1 dòng "ALL" cho mọi
  // khóa. Khung giờ đăng ký mặc định theo đợt; bật "khung giờ riêng" mới nhập giờ riêng cho khóa đó.
  type AudienceDraft = {
    code: string
    custom: boolean
    registrationStart: string
    registrationEnd: string
    quota: number
  }
  const initialStart = toInput(initial?.registrationStart)
  const initialEnd = toInput(initial?.registrationEnd)
  const [audiences, setAudiences] = useState<AudienceDraft[]>(() =>
    initial?.audiences.length
      ? initial.audiences.map((audience) => {
          const start = toInput(audience.registrationStart)
          const end = toInput(audience.registrationEnd)
          return {
            code: audience.code ?? audience.id,
            custom: start !== initialStart || end !== initialEnd,
            registrationStart: start,
            registrationEnd: end,
            quota: audience.quota,
          }
        })
      : [
          {
            code: cohortOptions()[0].code,
            custom: false,
            registrationStart: '',
            registrationEnd: '',
            quota: 0,
          },
        ],
  )
  const updateAudience = (index: number, patch: Partial<AudienceDraft>) =>
    setAudiences((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    )
  /** Khung giờ thực của khóa: riêng nếu bật, ngược lại theo đợt. */
  const windowOf = (item: AudienceDraft) =>
    item.custom
      ? { start: item.registrationStart, end: item.registrationEnd }
      : { start: registrationStart, end: registrationEnd }
  // Khi sửa đợt đã mở đăng ký, mốc đã qua giữ nguyên thì không bắt "phải ở tương lai".
  const initialAudienceStarts = new Set(
    (initialCampaign?.audiences ?? []).map((audience) => toInput(audience.registrationStart)),
  )
  const isPastStart = (value: string, unchanged: boolean) =>
    Boolean(value) && value < nowInput && !(isEdit && unchanged)

  const latestRegistrationEnd = stayEndDate ? `${addDaysYmd(stayEndDate, -1)}T00:00` : ''
  const stayStartWarning =
    stayStartDate && Number(stayStartDate.slice(8, 10)) > 28
      ? t('registrationCampaign.stayTerm.warnings.lateDay')
      : ''
  const [scopeType, setScopeType] = useState<CampaignSaveBody['scopeType']>(
    initial?.scopeType ?? 'ALL_BUILDINGS',
  )
  // Chỉ tiêu theo tòa (phạm vi SELECTED_BUILDINGS): buildingId → số giường, null = lấy hết giường còn trống
  const [buildingQuotas, setBuildingQuotas] = useState<BuildingQuotaDraft>(() =>
    Object.fromEntries(
      (initial?.buildingQuotas?.length
        ? initial.buildingQuotas.map((item) => [item.buildingId, item.quota])
        : (initial?.selectedBuildingIds ?? []).map((id) => [id, initial?.quota ?? 0])) as Array<
        [string, number]
      >,
    ),
  )
  const freeBeds = useCampaignFreeBeds(stayStartDate)
  // null khi đang tải hoặc tải lỗi: khóa các ô chỉ tiêu và không cho lưu.
  const limits = resolveQuota({
    freeBeds: freeBeds.ready
      ? Object.fromEntries(freeBeds.buildings.map((item) => [item.buildingId, item.freeBeds]))
      : null,
    allBuildings: scopeType === 'ALL_BUILDINGS',
    buildingQuotas,
    totalQuota: quota,
  })
  const needsBuilding =
    scopeType === 'SELECTED_BUILDINGS' && limits !== null && !limits.buildingQuotas.length
  const quotaError =
    !limits || needsBuilding
      ? ''
      : limits.scopeFreeBeds === 0
        ? t('registrationCampaign.messages.noFreeBeds')
        : limits.totalOverFree
          ? t('registrationCampaign.messages.quotaOverFree', { count: limits.scopeFreeBeds })
          : limits.totalOverAllocated
            ? t('registrationCampaign.messages.buildingQuotaTooSmall')
            : ''
  const cohortChoices = [
    ...cohortOptions(),
    // Giữ được khóa cũ hơn đang có trong đợt khi sửa
    ...audiences
      .filter(
        (item) =>
          item.code !== ALL_AUDIENCE_CODE &&
          !cohortOptions().some((option) => option.code === item.code),
      )
      .map((item) => ({ code: item.code, yearOfStudy: 0 })),
  ]
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let active = true
    stayTermApi
      .all()
      .then((terms) => {
        if (active) setStayTerms(terms)
      })
      .catch((cause) => {
        if (!active) return
        setStayTerms([])
        notify(
          cause instanceof Error ? cause.message : t('stayTermPage.messages.loadError'),
          'error',
        )
      })
    return () => {
      active = false
    }
  }, [notify, t])
  useEffect(() => {
    let active = true
    buildingApi
      .getAll({ page: 0, size: 100, status: 'active' })
      .then((result) => {
        if (active) setBuildings(result.content)
      })
      .catch(() => {
        if (active) notify(t('registrationCampaign.messages.buildingsError'), 'error')
      })
    return () => {
      active = false
    }
  }, [notify, t])

  /** Lỗi đầu tiên của form (báo bằng toast khi lưu), hoặc rỗng nếu hợp lệ. */
  const firstError = (): string => {
    const m = (key: string) => t(`registrationCampaign.messages.${key}`)
    if (!stayTermId) return t('registrationCampaign.stayTerm.errors.noTerm')
    if (!name.trim() || !registrationStart || !registrationEnd || !stayStartDate || !stayEndDate)
      return m('invalidForm')
    if (
      selectedTerm &&
      (stayStartDate < selectedTerm.startDate || stayStartDate > selectedTerm.endDate)
    )
      return t('registrationCampaign.stayTerm.errors.startOutsideTerm')
    if (stayEndDate <= stayStartDate)
      return t('registrationCampaign.stayTerm.errors.endBeforeStart')
    if (stayMonths !== null && stayMonths < 1)
      return t('registrationCampaign.stayTerm.errors.tooShort')
    if (isPastStart(registrationStart, registrationStart === initialStart)) return m('startInPast')
    if (registrationEnd < registrationStart) return m('endBeforeStart')
    if (latestRegistrationEnd && registrationEnd > latestRegistrationEnd)
      return t('registrationCampaign.stayTerm.errors.registrationTooLate')
    if (!limits) return m(freeBeds.failed ? 'freeBedsError' : 'freeBedsPending')
    if (scopeType === 'SELECTED_BUILDINGS') {
      if (needsBuilding || limits.buildingQuotas.some((item) => item.quota < 1))
        return m('invalidBuildingQuota')
      const over = limits.buildingQuotas.find((item) => item.quota > item.freeBeds)
      if (over)
        return t('registrationCampaign.messages.buildingQuotaOverFree', {
          building:
            freeBeds.buildings.find((item) => item.buildingId === over.buildingId)?.buildingName ??
            '',
          count: over.freeBeds,
        })
    }
    if (quotaError) return quotaError
    if (limits.total < 1) return m('invalidForm')
    if (!audiences.length || audiences.some((item) => !item.code || item.quota < 1))
      return m('invalidForm')
    const codes = audiences.map((item) => item.code)
    if (new Set(codes).size !== codes.length) return m('duplicateCohort')
    if (codes.includes(ALL_AUDIENCE_CODE) && codes.length > 1) return m('allCohortAlone')
    if (audiences.reduce((sum, item) => sum + item.quota, 0) > limits.total)
      return m('cohortQuotaSumTooLarge')
    for (const item of audiences.filter((audience) => audience.custom)) {
      if (!item.registrationStart || !item.registrationEnd) return m('invalidForm')
      if (isPastStart(item.registrationStart, initialAudienceStarts.has(item.registrationStart)))
        return m('startInPast')
      if (item.registrationEnd < item.registrationStart) return m('endBeforeStart')
      if (item.registrationStart < registrationStart) return m('cohortStartBeforeCampaign')
      if (item.registrationEnd > registrationEnd) return m('cohortEndAfterCampaign')
    }
    return ''
  }

  const submit = async () => {
    const problem = firstError()
    if (problem || !limits) {
      notify(problem, 'error')
      return
    }
    const body: CampaignSaveBody = {
      name: name.trim(),
      registrationStart: toOffset(registrationStart),
      registrationEnd: toOffset(registrationEnd),
      checkInInstructions,
      totalQuota: limits.total,
      scopeType,
      selectedBuildingIds: limits.buildingQuotas.map((item) => item.buildingId),
      buildingQuotas: limits.buildingQuotas.map(({ buildingId, quota: buildingQuota }) => ({
        buildingId,
        quota: buildingQuota,
      })),
      audiences: audiences.map((item) => {
        const window = windowOf(item)
        return {
          audienceCode: item.code,
          registrationStart: toOffset(window.start),
          registrationEnd: toOffset(window.end),
          quota: item.quota,
        }
      }),
      description,
      stayTermId,
      stayStartDate,
      stayEndDate,
    }
    setSaving(true)
    try {
      await onSave(body)
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : t('registrationCampaign.messages.saveError'),
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  // Không đóng khi bấm ra ngoài: form dài, đóng nhầm là mất hết dữ liệu đã nhập.
  return (
    <div className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4">
      <form
        className="border-app-border bg-surface flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <ModalHeader
          title={
            isEdit
              ? t('registrationCampaign.form.editTitle')
              : prefill
                ? t('registrationCampaign.stayTerm.createNextTitle', {
                    code: prefill.sourceCampaignCode,
                  })
                : t('registrationCampaign.form.title')
          }
          onClose={onClose}
        />
        <div className="app-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {prefill && (
            <p className="bg-surface-muted text-app-muted rounded-lg px-3 py-2">
              {t('registrationCampaign.stayTerm.prefillNote', {
                capacity: prefill.bedCapacity.toLocaleString(locale),
                registered: prefill.currentRegisteredCount.toLocaleString(locale),
              })}
            </p>
          )}

          {/* 1. Thông tin chung */}
          <section className="space-y-3">
            <h3 className="text-app text-sm font-semibold">
              {t('registrationCampaign.form.general')}
            </h3>
            <Field label={t('registrationCampaign.form.name')} required>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="form-input"
                maxLength={255}
                placeholder={t('registrationCampaign.form.namePlaceholder')}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('registrationCampaign.details.description')}>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={2}
                  className="form-input resize-none"
                />
              </Field>
              <Field label={t('registrationCampaign.form.checkInInstructions')}>
                <textarea
                  value={checkInInstructions}
                  onChange={(event) => setCheckInInstructions(event.target.value)}
                  rows={2}
                  className="form-input resize-none"
                />
              </Field>
            </div>
          </section>

          {/* 2. Thời gian: đăng ký rồi tới kỳ lưu trú */}
          <section className="space-y-3">
            <h3 className="text-app text-sm font-semibold">
              {t('registrationCampaign.form.timeSection')}
            </h3>
            <Field label={t('registrationCampaign.stayTerm.select')} required>
              <Dropdown
                value={stayTermId}
                onChange={chooseTerm}
                placeholder={t('registrationCampaign.stayTerm.selectPlaceholder')}
                options={(stayTerms ?? [])
                  .filter((term) => term.status !== 'ENDED' || term.id === stayTermId)
                  .map((term) => ({
                    value: term.id,
                    label: `${term.name} (${formatYmd(term.startDate)} – ${formatYmd(term.endDate)})`,
                  }))}
              />
            </Field>
            {stayTerms !== null && stayTerms.length === 0 && (
              <p className="text-warning text-xs">{t('registrationCampaign.stayTerm.noTerms')}</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('registrationCampaign.table.fromDate')} required>
                <DateTimePicker
                  min={isEdit ? undefined : nowInput}
                  value={registrationStart}
                  onChange={setRegistrationStart}
                />
              </Field>
              <Field label={t('registrationCampaign.table.toDate')} required>
                <DateTimePicker
                  min={registrationStart || nowInput}
                  max={latestRegistrationEnd || undefined}
                  value={registrationEnd}
                  onChange={setRegistrationEnd}
                />
              </Field>
              <Field label={t('registrationCampaign.stayTerm.stayStart')} required>
                <DatePicker
                  min={selectedTerm?.startDate}
                  max={selectedTerm?.endDate}
                  value={stayStartDate}
                  onChange={setStayStartDate}
                  disabled={!selectedTerm}
                  aria-label={t('registrationCampaign.stayTerm.stayStart')}
                />
              </Field>
              <Field label={t('registrationCampaign.stayTerm.end')}>
                <input
                  className="form-input"
                  readOnly
                  value={stayEndDate ? formatYmd(stayEndDate) : '—'}
                  aria-label={t('registrationCampaign.stayTerm.end')}
                />
              </Field>
            </div>
            <p className="text-app">
              {t('registrationCampaign.stayTerm.monthsLabel')}:{' '}
              <span className="font-semibold">
                {stayMonths !== null && stayMonths >= 0
                  ? t('registrationCampaign.stayTerm.months', {
                      count: formatMonths(stayMonths, locale),
                    })
                  : '—'}
              </span>
              <span className="text-app-muted"> · {t('registrationCampaign.stayTerm.rule')}</span>
            </p>
            <p className="text-app-muted text-xs">
              {t('registrationCampaign.stayTerm.stayStartHint')} ·{' '}
              {t('registrationCampaign.stayTerm.registrationRule')}
            </p>
            {stayStartWarning && <p className="text-warning text-xs">{stayStartWarning}</p>}
          </section>

          {/* 3. Chỉ tiêu: tổng, phạm vi tòa, phân bổ theo khóa */}
          <section className="space-y-3">
            <h3 className="text-app text-sm font-semibold">
              {t('registrationCampaign.form.quotaSection')}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Field label={t('registrationCampaign.table.quota')} required>
                  <input
                    min={1}
                    type="number"
                    value={limits ? limits.total || '' : ''}
                    onChange={(event) => setQuota(Number(event.target.value))}
                    disabled={!limits || needsBuilding}
                    placeholder={
                      freeBeds.loading ? t('registrationCampaign.form.freeBedsLoading') : undefined
                    }
                    aria-invalid={Boolean(quotaError)}
                    className="form-input disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </Field>
                <div className="mt-1 text-xs" aria-live="polite">
                  {freeBeds.failed ? (
                    <p className="text-danger">
                      {t('registrationCampaign.messages.freeBedsError')}{' '}
                      <button
                        type="button"
                        onClick={freeBeds.retry}
                        className="font-semibold underline"
                      >
                        {t('registrationCampaign.retry')}
                      </button>
                    </p>
                  ) : quotaError ? (
                    <p className="text-danger">{quotaError}</p>
                  ) : needsBuilding ? (
                    <p className="text-app-muted">{t('registrationCampaign.form.pickBuilding')}</p>
                  ) : limits ? (
                    <p className="text-app-muted">
                      {t('registrationCampaign.form.freeBedsInScope', {
                        count: limits.scopeFreeBeds,
                      })}
                      {!stayStartDate && ` ${t('registrationCampaign.form.freeBedsNow')}`}
                    </p>
                  ) : null}
                </div>
              </div>
              <Field label={t('registrationCampaign.form.scope')} required>
                <Dropdown
                  value={scopeType}
                  onChange={(value) => {
                    setScopeType(value as CampaignSaveBody['scopeType'])
                    setQuota(null)
                  }}
                  options={(['ALL_BUILDINGS', 'SELECTED_BUILDINGS'] as const).map((value) => ({
                    value,
                    label: t(`registrationCampaign.scopes.${value}`),
                  }))}
                />
              </Field>
            </div>
            {scopeType === 'SELECTED_BUILDINGS' && (
              <div>
                <p className="text-app-muted mb-2">
                  {t('registrationCampaign.form.buildingQuotaHint')}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {freeBeds.buildings.map(({ buildingId, buildingName, freeBeds: free }) => {
                    const checked = buildingId in buildingQuotas
                    const value = buildingQuotas[buildingId] ?? free
                    const gender = buildings.find((item) => item.id === buildingId)?.genderSummary
                    const over = limits?.overBuildingIds.includes(buildingId)
                    return (
                      <div
                        key={buildingId}
                        className={`${checked ? 'border-primary' : 'border-app-border'} space-y-2 rounded-lg border p-2.5`}
                      >
                        <label className="flex min-w-0 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!limits || (free === 0 && !checked)}
                            onChange={(event) => {
                              const next = { ...buildingQuotas }
                              if (event.target.checked) next[buildingId] = null
                              else delete next[buildingId]
                              setBuildingQuotas(next)
                              setQuota(null)
                            }}
                          />
                          <span className="text-app min-w-0 flex-1 truncate font-medium">
                            {buildingName}
                            {gender && (
                              <span className="text-app-muted font-normal">
                                {' '}
                                · {t(`registrationCampaign.form.buildingGender.${gender}`)}
                              </span>
                            )}
                          </span>
                          <span className="text-app-muted shrink-0 text-xs">
                            {limits
                              ? t('registrationCampaign.form.freeBeds', { count: free })
                              : '—'}
                          </span>
                        </label>
                        {checked && (
                          <div className="flex items-center gap-2">
                            <span className="text-app-muted shrink-0">
                              {t('registrationCampaign.form.buildingQuota')}
                            </span>
                            <input
                              type="number"
                              min={1}
                              value={limits ? value || '' : ''}
                              disabled={!limits}
                              onChange={(event) =>
                                setBuildingQuotas((current) => ({
                                  ...current,
                                  [buildingId]: Number(event.target.value),
                                }))
                              }
                              aria-label={`${t('registrationCampaign.form.buildingQuota')} ${buildingName}`}
                              aria-invalid={Boolean(over)}
                              className="form-input min-w-0 flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                            />
                          </div>
                        )}
                        {checked && over && (
                          <p className="text-danger text-xs" aria-live="polite">
                            {t('registrationCampaign.messages.buildingQuotaMax', { count: free })}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <p className="text-app font-medium">{t('registrationCampaign.allocation')}</p>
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
                          min={1}
                          type="number"
                          value={audience.quota || ''}
                          onChange={(event) =>
                            updateAudience(index, { quota: Number(event.target.value) })
                          }
                          className="form-input"
                        />
                      </Field>
                    </div>
                    {audiences.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAudiences((current) => current.filter((_, i) => i !== index))
                        }
                        aria-label={t('common.delete')}
                        className="text-danger interactive-muted grid h-10 w-10 place-items-center rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <label className="text-app flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={audience.custom}
                      onChange={(event) =>
                        updateAudience(index, {
                          custom: event.target.checked,
                          // Bật lần đầu: điền sẵn khung giờ của đợt để chỉnh tiếp.
                          ...(event.target.checked && !audience.registrationStart
                            ? { registrationStart, registrationEnd }
                            : {}),
                        })
                      }
                    />
                    {t('registrationCampaign.form.customWindow')}
                  </label>
                  {audience.custom && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        label={t('registrationCampaign.form.cohortRegistrationStart')}
                        required
                      >
                        <DateTimePicker
                          min={registrationStart || nowInput}
                          max={registrationEnd || undefined}
                          value={audience.registrationStart}
                          onChange={(v) => updateAudience(index, { registrationStart: v })}
                        />
                      </Field>
                      <Field label={t('registrationCampaign.form.cohortRegistrationEnd')} required>
                        <DateTimePicker
                          min={audience.registrationStart || registrationStart || nowInput}
                          max={registrationEnd || undefined}
                          value={audience.registrationEnd}
                          onChange={(v) => updateAudience(index, { registrationEnd: v })}
                        />
                      </Field>
                    </div>
                  )}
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
                        custom: false,
                        registrationStart: '',
                        registrationEnd: '',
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
          </section>
        </div>
        <div className="border-app-border flex shrink-0 justify-end gap-2 border-t p-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? t('registrationCampaign.form.saving')
              : isEdit
                ? t('registrationCampaign.form.save')
                : t('registrationCampaign.create')}
          </Button>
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
/** Nhãn + ô nhập. Lỗi kiểm tra báo bằng toast khi lưu, không hiện dưới ô. */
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
