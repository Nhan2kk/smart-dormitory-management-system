import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { Banknote, BedDouble, Grid2X2, Printer, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppStore } from '../../../app/store'
import {
  Button,
  Dropdown,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  StatCard,
  StatCardGrid,
  RefreshButton,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { RevenueCategoryTable, RevenueTopRoomsTable } from '../components/RevenueReportTables'
import type { RevenueCategory, RevenueReportData, RevenueSnapshot } from '../../../common/types'
import { reportApi } from '../api/report.api'
import { REVENUE_CATEGORIES } from '../constants'
import { useAcademicYearReport } from '../hooks/useAcademicYearReport'
import { SEMESTERS, currentSemester, monthsInRange, semesterMonths, uniqueValues } from '../utils'

const EMPTY_REPORT: RevenueReportData = {
  academicYear: '',
  previousAcademicYear: '',
  academicYears: [],
  rows: [],
  previousRows: [],
}

const CATEGORY_STYLE: Record<RevenueCategory, { fill: string; marker: string }> = {
  room: { fill: 'fill-primary', marker: 'bg-primary' },
  utilities: { fill: 'fill-secondary', marker: 'bg-secondary' },
  services: { fill: 'fill-warning', marker: 'bg-warning' },
  penalties: { fill: 'fill-danger', marker: 'bg-danger' },
}

const sumAmount = (rows: RevenueSnapshot[]) => rows.reduce((total, row) => total + row.amount, 0)

type ReportFilters = { fromMonth: string; toMonth: string; building: string; category: string }

export function RevenueReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [academicYear, setAcademicYear] = useState('')
  const [semester, setSemester] = useState<string>(currentSemester())
  const [fromMonth, setFromMonth] = useState('')
  const [toMonth, setToMonth] = useState('')
  const [building, setBuilding] = useState('all')
  const [category, setCategory] = useState('all')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number) => `${formatter.format(value)} ${t('revenueReport.currency')}`
  const displayBuilding = (value: string) =>
    value ? t('revenueReport.buildingLabel', { name: value.replace(/^Tòa\s+/i, '') }) : '—'
  const { data, loading, reload } = useAcademicYearReport(
    reportApi.revenue,
    academicYear,
    EMPTY_REPORT,
    'revenueReport.messages.loadFailed',
  )
  const selectedYear = academicYear || data.academicYear
  const buildings = useMemo(() => uniqueValues(data.rows.map((row) => row.building)), [data.rows])
  const months = semesterMonths(semester)
  const firstMonth = String(months[0])
  const lastMonth = String(months[months.length - 1])
  const selectedFromMonth = fromMonth || firstMonth
  const selectedToMonth = toMonth || lastMonth
  const rangeMonths = monthsInRange(semester, Number(selectedFromMonth), Number(selectedToMonth))
  const inScope = (row: RevenueSnapshot) =>
    row.semester === semester &&
    rangeMonths.includes(row.month) &&
    (building === 'all' || row.building === building) &&
    (category === 'all' || row.category === category)

  const scopeRows = data.rows.filter(inScope)
  const previousScopeRows = data.previousRows.filter(inScope)

  const categoryTotal = (rows: RevenueSnapshot[], value: RevenueCategory) =>
    sumAmount(rows.filter((row) => row.category === value))
  const changeRate = (current: number, previous: number) =>
    previous === 0 ? 0 : Number((((current - previous) / previous) * 100).toFixed(1))

  const total = sumAmount(scopeRows)
  const previousTotal = sumAmount(previousScopeRows)
  const categoryTotals = Object.fromEntries(
    REVENUE_CATEGORIES.map((value) => [value, categoryTotal(scopeRows, value)]),
  ) as Record<RevenueCategory, number>
  const previousCategoryTotals = Object.fromEntries(
    REVENUE_CATEGORIES.map((value) => [value, categoryTotal(previousScopeRows, value)]),
  ) as Record<RevenueCategory, number>

  const monthlyData = rangeMonths.map((month) => {
    const rows = scopeRows.filter((row) => row.month === month)
    return {
      month: t('revenueReport.shortMonth', { month }),
      room: categoryTotal(rows, 'room'),
      utilities: categoryTotal(rows, 'utilities'),
      services: categoryTotal(rows, 'services'),
      penalties: categoryTotal(rows, 'penalties'),
      total: sumAmount(rows),
    }
  })

  const compositionData = REVENUE_CATEGORIES.map((value) => ({
    category: value,
    value: categoryTotals[value],
    fill: CATEGORY_STYLE[value].fill,
  })).filter((item) => item.value > 0)

  const buildingData = buildings
    .filter((value) => building === 'all' || value === building)
    .map((value) => {
      const rows = scopeRows.filter((row) => row.building === value)
      return {
        building: displayBuilding(value),
        room: categoryTotal(rows, 'room'),
        utilities: categoryTotal(rows, 'utilities'),
        services: categoryTotal(rows, 'services'),
        penalties: categoryTotal(rows, 'penalties'),
      }
    })

  const topRooms = Array.from(new Set(scopeRows.map((row) => row.room)))
    .map((room) => {
      const rows = scopeRows.filter((row) => row.room === room)
      return { room, building: rows[0]?.building ?? '', amount: sumAmount(rows) }
    })
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 5)
  const categoryRows = REVENUE_CATEGORIES.map((category) => ({
    category,
    amount: categoryTotals[category],
    ratio: total === 0 ? 0 : (categoryTotals[category] / total) * 100,
    change: changeRate(categoryTotals[category], previousCategoryTotals[category]),
  }))

  const printReport = () => {
    window.print()
    notify(t('revenueReport.messages.printOpened'), 'success')
  }

  const advancedFilters: ReportFilters = {
    fromMonth: selectedFromMonth,
    toMonth: selectedToMonth,
    building,
    category,
  }
  const defaultAdvancedFilters: ReportFilters = {
    fromMonth: firstMonth,
    toMonth: lastMonth,
    building: 'all',
    category: 'all',
  }
  const advancedFilterOptions: Record<
    keyof ReportFilters,
    Array<{ value: string; label: string }>
  > = {
    fromMonth: months.map((month) => ({
      value: String(month),
      label: t('revenueReport.filters.fromMonth', { month }),
    })),
    toMonth: months.map((month) => ({
      value: String(month),
      label: t('revenueReport.filters.toMonth', { month }),
    })),
    building: [
      { value: 'all', label: t('revenueReport.filters.allBuildings') },
      ...buildings.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    category: [
      { value: 'all', label: t('revenueReport.filters.allCategories') },
      ...REVENUE_CATEGORIES.map((value) => ({
        value,
        label: t(`revenueReport.categories.${value}`),
      })),
    ],
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('revenueReport.title')}</h1>
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.REPORT_REVENUE_EXPORT}>
            <Button variant="secondary" onClick={printReport}>
              <span className="flex items-center gap-2">
                <Printer size={16} /> {t('revenueReport.exportPdf')}
              </span>
            </Button>
            <ExportButton tableId="reports.revenue-category" variant="secondary" />
          </PermissionGate>
          <RefreshButton onClick={() => void reload()} loading={loading} />
        </div>
      </header>

      <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
        <SearchToolbar<ReportFilters>
          leading={
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown
                value={selectedYear}
                onChange={(value) => {
                  setAcademicYear(value)
                  setBuilding('all')
                }}
                options={data.academicYears.map((value) => ({
                  value,
                  label: `${t('revenueReport.filters.academicYear')}: ${value}`,
                }))}
              />
              <Dropdown
                value={semester}
                onChange={(value) => {
                  setSemester(value)
                  setFromMonth('')
                  setToMonth('')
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
            setFromMonth(next.fromMonth as typeof fromMonth)
            setToMonth(next.toMonth as typeof toMonth)
            setBuilding(next.building as typeof building)
            setCategory(next.category as typeof category)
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
            </>
          )}
        />
      </section>

      <StatCardGrid count={4}>
        <StatCard
          icon={Banknote}
          label={t('revenueReport.metrics.total')}
          value={currency(total)}
          trend={{
            value: changeRate(total, previousTotal),
            label: t('revenueReport.metrics.vsPrevious'),
          }}
          tone="green"
        />
        <StatCard
          icon={BedDouble}
          label={t('revenueReport.categories.room')}
          value={currency(categoryTotals.room)}
          trend={{
            value: changeRate(categoryTotals.room, previousCategoryTotals.room),
            label: t('revenueReport.metrics.vsPrevious'),
          }}
          tone="blue"
        />
        <StatCard
          icon={Zap}
          label={t('revenueReport.categories.utilities')}
          value={currency(categoryTotals.utilities)}
          trend={{
            value: changeRate(categoryTotals.utilities, previousCategoryTotals.utilities),
            label: t('revenueReport.metrics.vsPrevious'),
          }}
          tone="orange"
        />
        <StatCard
          icon={Grid2X2}
          label={t('revenueReport.metrics.other')}
          value={currency(categoryTotals.services + categoryTotals.penalties)}
          trend={{
            value: changeRate(
              categoryTotals.services + categoryTotals.penalties,
              previousCategoryTotals.services + previousCategoryTotals.penalties,
            ),
            label: t('revenueReport.metrics.vsPrevious'),
          }}
          tone="violet"
        />
      </StatCardGrid>

      <div className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[1.15_1_0%] xl:shrink xl:grid-cols-12">
        <article className="border-app-border bg-surface flex h-[310px] flex-col rounded-xl border p-3 xl:col-span-8 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('revenueReport.charts.monthly')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(value) => `${Math.round(Number(value) / 1_000_000)}M`}
                />
                <Tooltip
                  cursor={false}
                  content={({ active, label, payload }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div className="border-app-border bg-surface min-w-56 rounded-lg border p-3 shadow-lg">
                        <p className="text-app mb-2 font-semibold">{label}</p>
                        <div className="space-y-1.5">
                          {REVENUE_CATEGORIES.map((value) => {
                            const item = payload.find((entry) => entry.dataKey === value)
                            if (!item) return null
                            return (
                              <div key={value} className="flex items-center justify-between gap-4">
                                <span className="text-app flex items-center gap-2">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_STYLE[value].marker}`}
                                  />
                                  {t(`revenueReport.categories.${value}`)}
                                </span>
                                <strong className="text-app font-semibold">
                                  {currency(Number(item.value ?? 0))}
                                </strong>
                              </div>
                            )
                          })}
                          <div className="border-app-border flex items-center justify-between gap-4 border-t pt-1.5">
                            <span className="text-accent flex items-center gap-2">
                              <span className="bg-accent h-0.5 w-3 shrink-0 rounded-full" />
                              {t('revenueReport.metrics.total')}
                            </span>
                            <strong className="text-accent font-semibold">
                              {currency(
                                Number(
                                  payload.find((entry) => entry.dataKey === 'total')?.value ?? 0,
                                ),
                              )}
                            </strong>
                          </div>
                        </div>
                      </div>
                    )
                  }}
                />
                {REVENUE_CATEGORIES.map((value) => (
                  <Bar
                    key={value}
                    dataKey={value}
                    stackId="revenue"
                    name={t(`revenueReport.categories.${value}`)}
                    className={CATEGORY_STYLE[value].fill}
                    barSize={64}
                  />
                ))}
                <Line
                  type="monotone"
                  dataKey="total"
                  name={t('revenueReport.metrics.total')}
                  className="stroke-accent"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1">
            {REVENUE_CATEGORIES.map((value) => (
              <span key={value} className="text-app flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-sm ${CATEGORY_STYLE[value].marker}`}
                />
                {t(`revenueReport.categories.${value}`)}
              </span>
            ))}
            <span className="text-accent flex items-center gap-1.5">
              <span className="relative block h-2.5 w-4 shrink-0">
                <span className="bg-accent absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 rounded-full" />
                <span className="border-accent bg-surface absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" />
              </span>
              {t('revenueReport.metrics.total')}
            </span>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[310px] flex-col rounded-xl border p-3 xl:col-span-4 xl:h-full">
          <h2 className="text-app text-sm font-semibold">
            {t('revenueReport.charts.composition')}
          </h2>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(150px,1fr)_auto] items-center">
            <div className="relative h-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={compositionData}
                    dataKey="value"
                    innerRadius="58%"
                    outerRadius="82%"
                    stroke="none"
                  >
                    {compositionData.map((item) => (
                      <Cell key={item.category} className={item.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <strong className="text-app text-[22px] font-semibold">
                  {formatter.format(Math.round(total / 1_000_000))}M
                </strong>
                <span className="text-app-muted">{t('revenueReport.metrics.total')}</span>
              </div>
            </div>
            <div className="space-y-3 pr-2">
              {compositionData.map((item) => (
                <div key={item.category} className="flex items-center justify-between gap-4">
                  <span className="text-app flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${CATEGORY_STYLE[item.category].marker}`}
                    />
                    {t(`revenueReport.categories.${item.category}`)}
                  </span>
                  <strong className="text-app font-semibold">
                    {total === 0 ? 0 : ((item.value / total) * 100).toFixed(1)}%
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>

      <div className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[0.85_1_0%] xl:shrink xl:grid-cols-[1fr_1fr_1.08fr]">
        <article className="border-app-border bg-surface flex h-[245px] flex-col rounded-xl border p-3 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('revenueReport.charts.byBuilding')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buildingData} margin={{ top: 5, right: 3, left: -8, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis
                  dataKey="building"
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
                  content={({ active, label, payload }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div className="border-app-border bg-surface min-w-52 rounded-lg border p-3 shadow-lg">
                        <p className="text-app mb-2 font-semibold">{label}</p>
                        <div className="space-y-1.5">
                          {REVENUE_CATEGORIES.map((value) => {
                            const item = payload.find((entry) => entry.dataKey === value)
                            return (
                              <div key={value} className="flex items-center justify-between gap-4">
                                <span className="text-app flex items-center gap-2">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_STYLE[value].marker}`}
                                  />
                                  {t(`revenueReport.categories.${value}`)}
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
                {REVENUE_CATEGORIES.map((value) => (
                  <Bar
                    key={value}
                    dataKey={value}
                    stackId="building"
                    name={t(`revenueReport.categories.${value}`)}
                    className={CATEGORY_STYLE[value].fill}
                    barSize={42}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1">
            {REVENUE_CATEGORIES.map((value) => (
              <span key={value} className="text-app flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-sm ${CATEGORY_STYLE[value].marker}`}
                />
                {t(`revenueReport.categories.${value}`)}
              </span>
            ))}
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[245px] flex-col overflow-hidden rounded-xl border xl:h-full">
          <h2 className="text-app border-app-border border-b p-3 text-sm font-semibold">
            {t('revenueReport.table.topRooms')}
          </h2>
          <RevenueTopRoomsTable
            rows={topRooms}
            currency={currency}
            displayBuilding={displayBuilding}
          />
        </article>

        <article className="border-app-border bg-surface flex h-[245px] flex-col overflow-hidden rounded-xl border xl:h-full">
          <h2 className="text-app border-app-border border-b p-3 text-sm font-semibold">
            {t('revenueReport.table.byCategory')}
          </h2>
          <RevenueCategoryTable rows={categoryRows} currency={currency} />
        </article>
      </div>
    </section>
  )
}
