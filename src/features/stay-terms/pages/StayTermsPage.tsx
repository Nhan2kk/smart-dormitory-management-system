import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import {
  Button,
  ConfirmDialog,
  createActionsColumn,
  DataTable,
  DatePicker,
  Dropdown,
  PageSkeleton,
  RefreshButton,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import type {
  DataTableColumn,
  DataTableSort,
  StayTerm,
  StayTermPhase,
  StayTermType,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { formatMonths, formatYmd, monthsInclusive } from '../../../common/utils/stayTerm'
import { stayTermApi, type StayTermSaveBody } from '../api/stay-term.api'

const TERM_TYPES: StayTermType[] = ['FULL_YEAR', 'SEMESTER_1', 'SEMESTER_2', 'SUMMER']
const PHASE_CLASS: Record<StayTermPhase, string> = {
  UPCOMING: 'soft-warning',
  IN_TERM: 'soft-success',
  ENDED: 'bg-surface-muted text-app-muted',
}

/** Năm học hiện tại và vài năm kế tiếp/trước đó cho ô chọn ("2026-2027"). */
function academicYearOptions(extra?: string) {
  const now = new Date()
  const first = now.getMonth() + 1 >= 8 ? now.getFullYear() : now.getFullYear() - 1
  const years = [-1, 0, 1, 2].map((offset) => `${first + offset}-${first + offset + 1}`)
  return extra && !years.includes(extra) ? [extra, ...years] : years
}

/** Ngày mặc định theo loại kỳ trong năm học "yyyy-yyyy". */
function defaultDates(academicYear: string, type: StayTermType) {
  const first = Number(academicYear.slice(0, 4))
  const next = first + 1
  switch (type) {
    case 'FULL_YEAR':
      return { start: `${first}-08-01`, end: `${next}-05-31` }
    case 'SEMESTER_1':
      return { start: `${first}-08-01`, end: `${next}-01-15` }
    case 'SEMESTER_2':
      return { start: `${next}-01-16`, end: `${next}-05-31` }
    default:
      return { start: `${next}-06-01`, end: `${next}-07-31` }
  }
}

export function StayTermsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const [terms, setTerms] = useState<StayTerm[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [editing, setEditing] = useState<StayTerm | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<StayTerm | null>(null)
  const [busy, setBusy] = useState(false)
  const reload = () => setRefreshKey((value) => value + 1)
  const fail = (cause: unknown) =>
    notify(cause instanceof Error ? cause.message : t('stayTermPage.messages.loadError'), 'error')

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(
      () => {
        setLoading(true)
        stayTermApi
          .search({
            page: page - 1,
            size: pageSize,
            keyword: keyword.trim() || undefined,
            status: status === 'all' ? undefined : status,
            ...sortQuery(sort),
          })
          .then((result) => {
            if (!active) return
            setTerms(result.content)
            setTotalItems(result.totalElements)
          })
          .catch((cause: unknown) => {
            if (active)
              notify(
                cause instanceof Error ? cause.message : t('stayTermPage.messages.loadError'),
                'error',
              )
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      },
      keyword ? 300 : 0,
    )
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [keyword, notify, page, pageSize, refreshKey, sort, status, t])

  const confirmDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await stayTermApi.remove(deleting.id)
      notify(t('stayTermPage.messages.deleted'), 'success')
      reload()
    } catch (cause) {
      fail(cause)
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  const columns: DataTableColumn<StayTerm>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('stayTermPage.table.index'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_item, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'code',
      sortKey: 'code',
      header: t('stayTermPage.table.code'),
      width: 150,
      mobileRole: 'subtitle',
      cellClassName: 'text-app font-semibold',
      render: (item) => item.code,
    },
    {
      key: 'name',
      sortKey: 'name',
      header: t('stayTermPage.table.name'),
      width: 220,
      mobileRole: 'title',
      render: (item) => item.name,
    },
    {
      key: 'academicYear',
      sortKey: 'academicYear',
      header: t('stayTermPage.table.academicYear'),
      align: 'left',
      width: 120,
      render: (item) => item.academicYear,
    },
    {
      key: 'termType',
      header: t('stayTermPage.table.termType'),
      align: 'left',
      width: 120,
      render: (item) => t(`stayTermPage.types.${item.termType}`),
    },
    {
      key: 'startDate',
      sortKey: 'startDate',
      header: t('stayTermPage.table.period'),
      align: 'center',
      width: 230,
      render: (item) => (
        <span>
          {formatYmd(item.startDate)} – {formatYmd(item.endDate)}
          <span className="text-app-muted block text-xs">
            {t('registrationCampaign.stayTerm.months', {
              count: formatMonths(item.months, locale),
            })}
          </span>
        </span>
      ),
    },
    {
      key: 'campaignCount',
      header: t('stayTermPage.table.campaigns'),
      align: 'center',
      width: 110,
      render: (item) =>
        item.campaignCount > 0 ? (
          <Link
            to={`${ROUTE_PATHS.registrationCampaigns}?stayTerm=${encodeURIComponent(item.id)}`}
            title={t('stayTermPage.viewCampaigns', { name: item.name })}
            aria-label={t('stayTermPage.viewCampaigns', { name: item.name })}
            className="text-primary font-semibold underline underline-offset-4 hover:opacity-70"
          >
            {t('stayTermPage.campaignCount', { count: item.campaignCount })}
          </Link>
        ) : (
          item.campaignCount
        ),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('stayTermPage.table.status'),
      align: 'center',
      width: 130,
      render: (item) => (
        <span className={`${PHASE_CLASS[item.status]} status-badge`}>
          {t(`stayTermPage.status.${item.status}`)}
        </span>
      ),
    },
    createActionsColumn<StayTerm>({
      header: t('stayTermPage.table.actions'),
      getActions: (item) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: Pencil,
          hidden: item.status === 'ENDED',
          onClick: () => setEditing(item),
        },
        {
          key: 'delete',
          label: t('common.delete'),
          icon: Trash2,
          tone: 'danger',
          hidden: item.campaignCount > 0,
          onClick: () => setDeleting(item),
        },
      ],
    }),
  ]

  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('stayTermPage.title')} actions={['w-32', 'w-28']} />
        <SkeletonTablePanel toolbar columns={8} className="min-h-[560px] flex-1 xl:min-h-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={t('stayTermPage.confirmDelete.title')}
        message={t('stayTermPage.confirmDelete.message', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
        loading={busy}
      />
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('stayTermPage.title')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setCreating(true)}>
            <span className="flex items-center gap-2">
              <Plus size={16} /> {t('stayTermPage.create')}
            </span>
          </Button>
          <RefreshButton onClick={reload} loading={loading} />
        </div>
      </header>

      <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <SearchToolbar<{ status: string }>
          inline
          className="border-app-border shrink-0 border-b p-3"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('stayTermPage.filters.search')}
          hideActiveChips
          filters={{ status }}
          defaultFilters={{ status: 'all' }}
          onApply={(next) => {
            setStatus(next.status)
            setPage(1)
          }}
          activeChips={
            status !== 'all'
              ? [{ key: 'status' as const, label: t(`stayTermPage.status.${status}`) }]
              : []
          }
          renderFields={(draft, setField) => (
            <SearchSelect
              label={t('searchToolbar.fields.status')}
              value={draft.status}
              onChange={(value) => setField('status', value)}
              options={[
                { value: 'all', label: t('stayTermPage.filters.allStatuses') },
                ...(['UPCOMING', 'IN_TERM', 'ENDED'] as const).map((value) => ({
                  value,
                  label: t(`stayTermPage.status.${value}`),
                })),
              ]}
            />
          )}
        />
        <DataTable
          tableId="stay-terms.list"
          rows={terms}
          columns={columns}
          getRowKey={(item) => item.id}
          isLoading={loading}
          emptyContent={t('stayTermPage.empty')}
          features={{
            sorting: {
              enabled: true,
              mode: 'server',
              value: sort,
              onChange: (next) => {
                setSort(next)
                setPage(1)
              },
            },
          }}
          pagination={{
            currentPage: page,
            pageSize,
            totalItems,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
            pageSizeOptions: [10, 20, 50, 100],
          }}
        />
      </section>

      {(creating || editing) && (
        <StayTermModal
          initial={editing ?? undefined}
          locale={locale}
          onClose={() => {
            setCreating(false)
            setEditing(null)
          }}
          onSave={async (body) => {
            if (editing) {
              await stayTermApi.update(editing.id, { ...body, version: editing.version })
              notify(t('stayTermPage.messages.updated'), 'success')
            } else {
              await stayTermApi.create(body)
              notify(t('stayTermPage.messages.created'), 'success')
            }
            setCreating(false)
            setEditing(null)
            reload()
          }}
        />
      )}
    </div>
  )
}

function StayTermModal({
  initial,
  locale,
  onClose,
  onSave,
}: {
  initial?: StayTerm
  locale: string
  onClose: () => void
  onSave: (body: StayTermSaveBody) => Promise<void>
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const years = academicYearOptions(initial?.academicYear)
  const [academicYear, setAcademicYear] = useState(initial?.academicYear ?? years[1])
  const [termType, setTermType] = useState<StayTermType>(initial?.termType ?? 'FULL_YEAR')
  const [name, setName] = useState(initial?.name ?? '')
  const [startDate, setStartDate] = useState(
    initial?.startDate ?? defaultDates(years[1], 'FULL_YEAR').start,
  )
  const [endDate, setEndDate] = useState(
    initial?.endDate ?? defaultDates(years[1], 'FULL_YEAR').end,
  )
  const [description, setDescription] = useState(initial?.description ?? '')
  const [saving, setSaving] = useState(false)
  const months = startDate && endDate ? monthsInclusive(startDate, endDate) : null
  // Đổi năm học/loại kỳ khi tạo mới thì điền lại ngày mặc định.
  const applyDefaults = (year: string, type: StayTermType) => {
    if (initial) return
    const dates = defaultDates(year, type)
    setStartDate(dates.start)
    setEndDate(dates.end)
  }

  const firstError = () => {
    if (!academicYear || !termType || !startDate || !endDate)
      return t('stayTermPage.errors.required')
    if (endDate <= startDate) return t('registrationCampaign.stayTerm.errors.endBeforeStart')
    if (months !== null && months < 1) return t('registrationCampaign.stayTerm.errors.tooShort')
    const first = Number(academicYear.slice(0, 4))
    if (Number(startDate.slice(0, 4)) < first || Number(endDate.slice(0, 4)) > first + 1)
      return t('stayTermPage.errors.outsideYear', { year: academicYear })
    return ''
  }

  const submit = async () => {
    const problem = firstError()
    if (problem) {
      notify(problem, 'error')
      return
    }
    setSaving(true)
    try {
      await onSave({
        academicYear,
        termType,
        name: name.trim() || undefined,
        startDate,
        endDate,
        description: description.trim() || undefined,
      })
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : t('stayTermPage.messages.saveError'), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4">
      <form
        className="border-app-border bg-surface flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">
            {initial ? t('stayTermPage.form.editTitle') : t('stayTermPage.form.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-app-muted interactive-muted rounded-lg p-2"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('stayTermPage.form.academicYear')} required>
              <Dropdown
                value={academicYear}
                onChange={(value) => {
                  setAcademicYear(value)
                  applyDefaults(value, termType)
                }}
                options={years.map((value) => ({ value, label: value }))}
              />
            </Field>
            <Field label={t('stayTermPage.form.termType')} required>
              <Dropdown
                value={termType}
                onChange={(value) => {
                  setTermType(value as StayTermType)
                  applyDefaults(academicYear, value as StayTermType)
                }}
                options={TERM_TYPES.map((value) => ({
                  value,
                  label: t(`stayTermPage.types.${value}`),
                }))}
              />
            </Field>
            <Field label={t('stayTermPage.form.startDate')} required>
              <DatePicker
                value={startDate}
                onChange={setStartDate}
                aria-label={t('stayTermPage.form.startDate')}
              />
            </Field>
            <Field label={t('stayTermPage.form.endDate')} required>
              <DatePicker
                min={startDate || undefined}
                value={endDate}
                onChange={setEndDate}
                aria-label={t('stayTermPage.form.endDate')}
              />
            </Field>
          </div>
          <p className="text-app">
            {t('registrationCampaign.stayTerm.monthsLabel')}:{' '}
            <span className="font-semibold">
              {months !== null && months >= 0
                ? t('registrationCampaign.stayTerm.months', { count: formatMonths(months, locale) })
                : '—'}
            </span>
            <span className="text-app-muted"> · {t('stayTermPage.form.noOverlapHint')}</span>
          </p>
          <Field label={t('stayTermPage.form.name')}>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="form-input"
              maxLength={255}
              placeholder={t('stayTermPage.form.namePlaceholder')}
            />
          </Field>
          <Field label={t('stayTermPage.form.description')}>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              className="form-input resize-none"
            />
          </Field>
        </div>
        <div className="border-app-border flex justify-end gap-2 border-t px-5 py-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {t('common.save')}
          </Button>
        </div>
      </form>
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
