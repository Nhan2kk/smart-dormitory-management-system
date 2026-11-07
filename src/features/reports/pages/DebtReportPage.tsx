import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { Banknote, CheckCircle2, Clock3, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Dropdown,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  StatCard,
  StatCardGrid,
  RefreshButton,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { DebtReportTable } from '../components/DebtReportTable'
import type { DebtReportData, DebtReportStatus } from '../../../common/types'
import { reportApi } from '../api/report.api'
import { REVENUE_CATEGORIES } from '../constants'
import { useAcademicYearReport } from '../hooks/useAcademicYearReport'
import { SEMESTERS, currentSemester, monthsInRange, semesterMonths, uniqueValues } from '../utils'

const EMPTY_REPORT: DebtReportData = { academicYear: '', academicYears: [], rows: [] }

const DEBT_SERIES = {
  current: { fill: 'fill-primary', marker: 'bg-primary' },
  overdue: { fill: 'fill-chart-danger', marker: 'bg-chart-danger' },
  paid: { fill: 'fill-success', marker: 'bg-success' },
} as const
const DEBT_SERIES_LABEL = {
  current: 'current',
  overdue: 'overdue',
  paid: 'collected',
} as const

type ReportFilters = {
  building: string
  category: string
  status: string
  fromMonth: string
  toMonth: string
}

export function DebtReportPage() {
  const { t, i18n } = useTranslation()
  const [academicYear, setAcademicYear] = useState('')
  const [semester, setSemester] = useState<string>(currentSemester())
  const [building, setBuilding] = useState('all')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [fromMonth, setFromMonth] = useState('')
  const [toMonth, setToMonth] = useState('')
  const [keyword, setKeyword] = useState('')
  const [sortBy, setSortBy] = useState('overdue')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number) => `${formatter.format(value)} ${t('debtReport.currency')}`
  const displayBuilding = (value: string) =>
    value ? t('debtReport.buildingLabel', { name: value.replace(/^Tòa\s+/i, '') }) : '—'
  const { data, loading, reload } = useAcademicYearReport(
    reportApi.debts,
    academicYear,
    EMPTY_REPORT,
    'debtReport.messages.loadFailed',
  )
  const selectedYear = academicYear || data.academicYear
  const buildings = useMemo(() => uniqueValues(data.rows.map((row) => row.building)), [data.rows])
  const months = semesterMonths(semester)
  const firstMonth = String(months[0])
  const lastMonth = String(months[months.length - 1])
  const selectedFromMonth = fromMonth || firstMonth
  const selectedToMonth = toMonth || lastMonth
  const rangeMonths = monthsInRange(semester, Number(selectedFromMonth), Number(selectedToMonth))

  const scopeRows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          row.semester === semester &&
          rangeMonths.includes(row.month) &&
          (building === 'all' || row.building === building) &&
          (category === 'all' || row.category === category) &&
          (status === 'all' || row.status === status),
      ),
    [building, category, data.rows, rangeMonths, semester, status],
  )

  const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
  const filteredRows = scopeRows.filter(
    (row) =>
      !normalizedKeyword ||
      row.studentCode.toLocaleLowerCase(locale).includes(normalizedKeyword) ||
      row.studentName.toLocaleLowerCase(locale).includes(normalizedKeyword) ||
      row.room.toLocaleLowerCase(locale).includes(normalizedKeyword),
  )
  const sortedRows = [...filteredRows].sort((left, right) => {
    if (sortBy === 'amount') return right.amount - left.amount
    if (sortBy === 'newest') return right.issuedDate.localeCompare(left.issuedDate)
    return right.overdueDays - left.overdueDays
  })
  const safePage = Math.min(page, Math.max(1, Math.ceil(sortedRows.length / pageSize)))

  const totalByStatus = (value: DebtReportStatus) =>
    scopeRows.filter((row) => row.status === value).reduce((sum, row) => sum + row.amount, 0)
  const totalDebt = scopeRows
    .filter((row) => row.status !== 'paid')
    .reduce((sum, row) => sum + row.amount, 0)
  const overdueDebt = totalByStatus('overdue')
  const currentDebt = totalByStatus('reminder') + totalByStatus('new')
  const collected = totalByStatus('paid')

  const monthlyData = rangeMonths.map((month) => {
    const rows = scopeRows.filter((row) => row.month === month)
    const total = (value: DebtReportStatus) =>
      rows.filter((row) => row.status === value).reduce((sum, row) => sum + row.amount, 0)
    return {
      month: t('debtReport.shortMonth', { month }),
      current: total('new') + total('reminder'),
      overdue: total('overdue'),
      paid: total('paid'),
    }
  })

  const categoryData = REVENUE_CATEGORIES.map((value) => {
    const rows = scopeRows.filter((row) => row.category === value)
    const total = (statusValue: DebtReportStatus) =>
      rows.filter((row) => row.status === statusValue).reduce((sum, row) => sum + row.amount, 0)
    return {
      category: t(`revenueReport.categories.${value}`),
      current: total('new') + total('reminder'),
      overdue: total('overdue'),
    }
  })

  const monthOptions = months.map((month) => ({
    value: String(month),
    label: t('debtReport.month', { month }),
  }))

  const advancedFilters: ReportFilters = {
    building,
    category,
    status,
    fromMonth: selectedFromMonth,
    toMonth: selectedToMonth,
  }
  const defaultAdvancedFilters: ReportFilters = {
    building: 'all',
    category: 'all',
    status: 'all',
    fromMonth: firstMonth,
    toMonth: lastMonth,
  }
  const advancedFilterOptions: Record<
    keyof ReportFilters,
    Array<{ value: string; label: string }>
  > = {
    building: [
      { value: 'all', label: t('debtReport.filters.allBuildings') },
      ...buildings.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    category: [
      { value: 'all', label: t('debtReport.filters.allCategories') },
      ...REVENUE_CATEGORIES.map((value) => ({
        value,
        label: t(`revenueReport.categories.${value}`),
      })),
    ],
    status: [
      { value: 'all', label: t('debtReport.filters.allStatuses') },
      ...(['overdue', 'reminder', 'new', 'paid'] as const).map((value) => ({
        value,
        label: t(`debtReport.status.${value}`),
      })),
    ],
    fromMonth: monthOptions.map((item) => ({
      ...item,
      label: `${t('debtReport.filters.from')} ${item.label}`,
    })),
    toMonth: monthOptions.map((item) => ({
      ...item,
      label: `${t('debtReport.filters.to')} ${item.label}`,
    })),
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('debtReport.title')}</h1>
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.REPORT_DEBT_EXPORT}>
            <ExportButton tableId="reports.debt" variant="secondary" />
          </PermissionGate>
          <RefreshButton onClick={() => void reload()} loading={loading} />
        </div>
      </header>

      <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
        <SearchToolbar<ReportFilters>
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('debtReport.filters.search')}
          leading={
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown
                value={selectedYear}
                onChange={(value) => {
                  setAcademicYear(value)
                  setBuilding('all')
                  setPage(1)
                }}
                options={data.academicYears.map((value) => ({ value, label: value }))}
              />
              <Dropdown
                value={semester}
                onChange={(value) => {
                  setSemester(value)
                  setFromMonth('')
                  setToMonth('')
                  setPage(1)
                }}
                options={SEMESTERS.map((value) => ({
                  value,
                  label: t(`revenueReport.semesters.${value}`),
                }))}
              />
            </div>
          }
          filters={advancedFilters}
          defaultFilters={defaultAdvancedFilters}
          onApply={(next) => {
            setBuilding(next.building as typeof building)
            setCategory(next.category as typeof category)
            setStatus(next.status as typeof status)
            setFromMonth(next.fromMonth as typeof fromMonth)
            setToMonth(next.toMonth as typeof toMonth)
            setPage(1)
          }}
          activeChips={(Object.keys(advancedFilterOptions) as Array<keyof ReportFilters>)
            .filter((key) => advancedFilters[key] !== defaultAdvancedFilters[key])
            .map((key) => ({
              key,
              label: `${t(`searchToolbar.fields.${key}`)}: ${
                advancedFilterOptions[key].find((option) => option.value === advancedFilters[key])
                  ?.label ?? advancedFilters[key]
              }`,
            }))}
          renderFields={(draft, setField) => (
            <>
              <SearchSelect
                label={t('searchToolbar.fields.building')}
                value={draft.building}
                onChange={(value) => setField('building', value)}
                options={advancedFilterOptions.building}
              />
              <SearchSelect
                label={t('searchToolbar.fields.category')}
                value={draft.category}
                onChange={(value) => setField('category', value)}
                options={advancedFilterOptions.category}
              />
              <SearchSelect
                label={t('searchToolbar.fields.status')}
                value={draft.status}
                onChange={(value) => setField('status', value)}
                options={advancedFilterOptions.status}
              />
              <SearchSelect
                label={t('searchToolbar.fields.fromMonth')}
                value={draft.fromMonth}
                onChange={(value) => setField('fromMonth', value)}
                options={advancedFilterOptions.fromMonth}
              />
              <SearchSelect
                label={t('searchToolbar.fields.toMonth')}
                value={draft.toMonth}
                onChange={(value) => setField('toMonth', value)}
                options={advancedFilterOptions.toMonth}
              />
            </>
          )}
        />
      </section>

      <StatCardGrid count={4}>
        <StatCard
          icon={Banknote}
          label={t('debtReport.metrics.totalDebt')}
          value={currency(totalDebt)}
          note={{ text: t('debtReport.metrics.unpaidTotal') }}
          tone="red"
        />
        <StatCard
          icon={Clock3}
          label={t('debtReport.metrics.overdue')}
          value={currency(overdueDebt)}
          note={{ text: t('debtReport.metrics.needsAction') }}
          tone="orange"
        />
        <StatCard
          icon={FileText}
          label={t('debtReport.metrics.current')}
          value={currency(currentDebt)}
          note={{ text: t('debtReport.metrics.notDue') }}
          tone="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label={t('debtReport.metrics.collected')}
          value={currency(collected)}
          note={{ text: t('debtReport.metrics.selectedPeriod') }}
          tone="green"
        />
      </StatCardGrid>

      <div className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[0.9_1_0%] xl:shrink xl:grid-cols-12">
        <article className="border-app-border bg-surface flex h-[275px] flex-col rounded-xl border p-3 xl:col-span-7 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('debtReport.charts.trend')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyData} margin={{ top: 8, right: 12, left: 2, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) => `${Math.round(Number(value) / 1_000_000)}M`}
                />
                <Tooltip
                  cursor={false}
                  content={({ active, label, payload }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div className="border-app-border bg-surface min-w-52 rounded-lg border p-3 shadow-lg">
                        <p className="text-app mb-2 font-semibold">{label}</p>
                        <div className="space-y-1.5">
                          {(['current', 'overdue', 'paid'] as const).map((key) => {
                            const item = payload.find((entry) => entry.dataKey === key)
                            return (
                              <div key={key} className="flex items-center justify-between gap-4">
                                <span className="text-app flex items-center gap-2">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${DEBT_SERIES[key].marker}`}
                                  />
                                  {t(`debtReport.metrics.${DEBT_SERIES_LABEL[key]}`)}
                                </span>
                                <strong className="text-app font-semibold">
                                  {currency(Number(item?.value ?? 0))}
                                </strong>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  }}
                />
                <Bar
                  dataKey="current"
                  stackId="debt"
                  name={t('debtReport.metrics.current')}
                  className={DEBT_SERIES.current.fill}
                  barSize={42}
                />
                <Bar
                  dataKey="overdue"
                  stackId="debt"
                  name={t('debtReport.metrics.overdue')}
                  className={DEBT_SERIES.overdue.fill}
                  barSize={42}
                />
                <Line
                  type="monotone"
                  dataKey="paid"
                  name={t('debtReport.metrics.collected')}
                  className="!stroke-success"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-x-4 gap-y-1 pt-1">
            {(['current', 'overdue', 'paid'] as const).map((key) => (
              <span key={key} className="text-app flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DEBT_SERIES[key].marker}`} />
                {t(`debtReport.metrics.${DEBT_SERIES_LABEL[key]}`)}
              </span>
            ))}
          </div>
        </article>
        <article className="border-app-border bg-surface flex h-[275px] flex-col rounded-xl border p-3 xl:col-span-5 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('debtReport.charts.byCategory')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -5, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) => `${Math.round(Number(value) / 1_000_000)}M`}
                />
                <Tooltip
                  cursor={false}
                  formatter={(value, name) => [currency(Number(value ?? 0)), name]}
                  contentStyle={{ borderRadius: 8 }}
                />
                <Bar
                  dataKey="current"
                  name={t('debtReport.metrics.current')}
                  className={DEBT_SERIES.current.fill}
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="overdue"
                  name={t('debtReport.metrics.overdue')}
                  className={DEBT_SERIES.overdue.fill}
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-x-4 gap-y-1 pt-1">
            {(['current', 'overdue'] as const).map((key) => (
              <span key={key} className="text-app flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${DEBT_SERIES[key].marker}`} />
                {t(`debtReport.metrics.${key}`)}
              </span>
            ))}
          </div>
        </article>
      </div>

      <article className="border-app-border bg-surface flex min-h-[360px] shrink-0 flex-[1.1_1_0%] flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:shrink">
        <div className="border-app-border flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          <h2 className="text-app mr-auto text-sm font-semibold">{t('debtReport.table.title')}</h2>
          <Dropdown
            className="w-52"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'overdue', label: t('debtReport.sort.overdue') },
              { value: 'amount', label: t('debtReport.sort.amount') },
              { value: 'newest', label: t('debtReport.sort.newest') },
            ]}
          />
        </div>
        <DebtReportTable
          rows={sortedRows}
          loading={loading}
          currency={currency}
          pagination={{
            currentPage: safePage,
            pageSize,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
          }}
        />
      </article>
    </section>
  )
}
