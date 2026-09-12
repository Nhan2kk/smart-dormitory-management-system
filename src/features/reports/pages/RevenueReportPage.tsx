import { Banknote, BedDouble, Download, Grid2X2, Printer, RotateCcw, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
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
import { Button, Dropdown, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type { RevenueCategory, RevenueSnapshot } from '../../../common/types'
import {
  MOCK_REVENUE_REPORT,
  REVENUE_ACADEMIC_YEARS,
  REVENUE_BUILDINGS,
  REVENUE_CATEGORIES,
} from '../../../mocks/revenue-report.mock'

const CATEGORY_STYLE: Record<RevenueCategory, { fill: string; marker: string }> = {
  room: { fill: 'fill-primary', marker: 'bg-primary' },
  utilities: { fill: 'fill-secondary', marker: 'bg-secondary' },
  services: { fill: 'fill-warning', marker: 'bg-warning' },
  penalties: { fill: 'fill-danger', marker: 'bg-danger' },
}

const sumAmount = (rows: RevenueSnapshot[]) => rows.reduce((total, row) => total + row.amount, 0)

function RevenueMetricCard({
  icon: Icon,
  label,
  value,
  change,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: string
  change: number
  tone: string
}) {
  const { t } = useTranslation()
  return (
    <article className="border-app-border bg-surface flex min-h-24 items-center gap-3 rounded-xl border p-3">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-app-muted text-sm font-semibold">{label}</h2>
        <strong className="text-app mt-1 block truncate text-[22px] leading-none font-semibold">
          {value}
        </strong>
        <p className={`mt-1 ${change >= 0 ? 'text-success' : 'text-danger'}`}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%{' '}
          <span className="text-app-muted">{t('revenueReport.metrics.vsPrevious')}</span>
        </p>
      </div>
    </article>
  )
}

export function RevenueReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [academicYear, setAcademicYear] = useState('2025 - 2026')
  const [semester, setSemester] = useState('semester_2')
  const [fromMonth, setFromMonth] = useState('4')
  const [toMonth, setToMonth] = useState('6')
  const [building, setBuilding] = useState('all')
  const [category, setCategory] = useState('all')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number) => `${formatter.format(value)} ${t('revenueReport.currency')}`
  const displayBuilding = (value: string) =>
    t('revenueReport.buildingLabel', { name: value.replace('Tòa ', '') })
  const startMonth = Math.min(Number(fromMonth), Number(toMonth))
  const endMonth = Math.max(Number(fromMonth), Number(toMonth))
  const previousAcademicYear = academicYear === '2025 - 2026' ? '2024 - 2025' : '2023 - 2024'

  const scopeRows = useMemo(
    () =>
      MOCK_REVENUE_REPORT.filter(
        (row) =>
          row.academicYear === academicYear &&
          row.semester === semester &&
          row.month >= startMonth &&
          row.month <= endMonth &&
          (building === 'all' || row.building === building) &&
          (category === 'all' || row.category === category),
      ),
    [academicYear, building, category, endMonth, semester, startMonth],
  )

  const previousScopeRows = useMemo(
    () =>
      MOCK_REVENUE_REPORT.filter(
        (row) =>
          row.academicYear === previousAcademicYear &&
          row.semester === semester &&
          row.month >= startMonth &&
          row.month <= endMonth &&
          (building === 'all' || row.building === building) &&
          (category === 'all' || row.category === category),
      ),
    [building, category, endMonth, previousAcademicYear, semester, startMonth],
  )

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

  const monthlyData = Array.from({ length: endMonth - startMonth + 1 }, (_, index) => {
    const month = startMonth + index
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

  const buildingData = REVENUE_BUILDINGS.filter(
    (value) => building === 'all' || value === building,
  ).map((value) => {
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

  const resetFilters = () => {
    setAcademicYear('2025 - 2026')
    setSemester('semester_2')
    setFromMonth('4')
    setToMonth('6')
    setBuilding('all')
    setCategory('all')
  }

  const exportCsv = () => {
    const csv = [
      [
        t('revenueReport.table.category'),
        t('revenueReport.table.amount'),
        t('revenueReport.table.ratio'),
      ].join(','),
      ...REVENUE_CATEGORIES.map((value) =>
        [
          t(`revenueReport.categories.${value}`),
          categoryTotals[value],
          total === 0 ? 0 : `${((categoryTotals[value] / total) * 100).toFixed(1)}%`,
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `revenue-report-${academicYear.replaceAll(' ', '')}-${startMonth}-${endMonth}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('revenueReport.messages.exported'), 'success')
  }

  const printReport = () => {
    window.print()
    notify(t('revenueReport.messages.printOpened'), 'success')
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('revenueReport.title')}</h1>
        <PermissionGate permission={PERMISSIONS.REPORT_EXPORT}>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={printReport}>
              <span className="flex items-center gap-2">
                <Printer size={16} /> {t('revenueReport.exportPdf')}
              </span>
            </Button>
            <Button variant="secondary" onClick={exportCsv}>
              <span className="flex items-center gap-2">
                <Download size={16} /> {t('revenueReport.exportExcel')}
              </span>
            </Button>
          </div>
        </PermissionGate>
      </header>

      <div className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[180px_130px_140px_140px_160px_minmax(170px,1fr)_auto]">
        <Dropdown
          value={academicYear}
          onChange={setAcademicYear}
          options={REVENUE_ACADEMIC_YEARS.map((value) => ({
            value,
            label: `${t('revenueReport.filters.academicYear')}: ${value}`,
          }))}
        />
        <Dropdown
          value={semester}
          onChange={setSemester}
          options={['semester_1', 'semester_2'].map((value) => ({
            value,
            label: t(`revenueReport.semesters.${value}`),
          }))}
        />
        <Dropdown
          value={fromMonth}
          onChange={setFromMonth}
          options={Array.from({ length: 12 }, (_, index) => ({
            value: String(index + 1),
            label: t('revenueReport.filters.fromMonth', { month: index + 1 }),
          }))}
        />
        <Dropdown
          value={toMonth}
          onChange={setToMonth}
          options={Array.from({ length: 12 }, (_, index) => ({
            value: String(index + 1),
            label: t('revenueReport.filters.toMonth', { month: index + 1 }),
          }))}
        />
        <Dropdown
          value={building}
          onChange={setBuilding}
          options={[
            { value: 'all', label: t('revenueReport.filters.allBuildings') },
            ...REVENUE_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
          ]}
        />
        <Dropdown
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: t('revenueReport.filters.allCategories') },
            ...REVENUE_CATEGORIES.map((value) => ({
              value,
              label: t(`revenueReport.categories.${value}`),
            })),
          ]}
        />
        <Button variant="secondary" onClick={resetFilters}>
          <span className="flex items-center justify-center gap-2 whitespace-nowrap">
            <RotateCcw size={15} /> {t('revenueReport.filters.reset')}
          </span>
        </Button>
      </div>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RevenueMetricCard
          icon={Banknote}
          label={t('revenueReport.metrics.total')}
          value={currency(total)}
          change={changeRate(total, previousTotal)}
          tone="soft-success"
        />
        <RevenueMetricCard
          icon={BedDouble}
          label={t('revenueReport.categories.room')}
          value={currency(categoryTotals.room)}
          change={changeRate(categoryTotals.room, previousCategoryTotals.room)}
          tone="soft-primary"
        />
        <RevenueMetricCard
          icon={Zap}
          label={t('revenueReport.categories.utilities')}
          value={currency(categoryTotals.utilities)}
          change={changeRate(categoryTotals.utilities, previousCategoryTotals.utilities)}
          tone="soft-warning"
        />
        <RevenueMetricCard
          icon={Grid2X2}
          label={t('revenueReport.metrics.other')}
          value={currency(categoryTotals.services + categoryTotals.penalties)}
          change={changeRate(
            categoryTotals.services + categoryTotals.penalties,
            previousCategoryTotals.services + previousCategoryTotals.penalties,
          )}
          tone="soft-accent"
        />
      </div>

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
          <div className="min-h-0 flex-1 overflow-hidden">
            <table className="h-full w-full table-fixed">
              <colgroup>
                <col className="w-[48px]" />
                <col className="w-[78px]" />
                <col className="w-[92px]" />
                <col />
              </colgroup>
              <thead className="table-head text-app-muted sticky top-0">
                <tr>
                  <th className="px-2 py-1.5 font-semibold">{t('common.sequenceNumber')}</th>
                  <th className="px-2 py-1.5 font-semibold">{t('revenueReport.table.room')}</th>
                  <th className="px-2 py-1.5 font-semibold">{t('revenueReport.table.building')}</th>
                  <th className="px-2 py-1.5 font-semibold">{t('revenueReport.table.amount')}</th>
                </tr>
              </thead>
              <tbody>
                {topRooms.map((item, index) => (
                  <tr key={item.room} className="hover:bg-secondary/10">
                    <td data-column="index" className="px-2 py-1.5">
                      {index + 1}
                    </td>
                    <td className="px-2 py-1.5 text-center font-semibold">{item.room}</td>
                    <td className="px-2 py-1.5 text-center">{displayBuilding(item.building)}</td>
                    <td className="text-primary px-2 py-1.5 text-right font-semibold tabular-nums">
                      {currency(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[245px] flex-col overflow-hidden rounded-xl border xl:h-full">
          <h2 className="text-app border-app-border border-b p-3 text-sm font-semibold">
            {t('revenueReport.table.byCategory')}
          </h2>
          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[450px] table-fixed">
              <colgroup>
                <col className="w-[48px]" />
                <col className="w-[116px]" />
                <col className="w-[130px]" />
                <col className="w-[62px]" />
                <col className="w-[106px]" />
              </colgroup>
              <thead className="table-head text-app-muted sticky top-0">
                <tr>
                  <th className="px-2 py-2 font-semibold">{t('common.sequenceNumber')}</th>
                  <th className="px-2 py-2 font-semibold">{t('revenueReport.table.category')}</th>
                  <th className="px-2 py-2 font-semibold">{t('revenueReport.table.amount')}</th>
                  <th className="px-2 py-2 font-semibold">{t('revenueReport.table.ratio')}</th>
                  <th className="px-2 py-2 font-semibold">{t('revenueReport.table.change')}</th>
                </tr>
              </thead>
              <tbody>
                {REVENUE_CATEGORIES.map((value, index) => {
                  const change = changeRate(categoryTotals[value], previousCategoryTotals[value])
                  return (
                    <tr key={value} className="hover:bg-secondary/10">
                      <td data-column="index" className="px-2 py-2">
                        {index + 1}
                      </td>
                      <td className="px-2 py-2">{t(`revenueReport.categories.${value}`)}</td>
                      <td className="text-primary px-2 py-2 text-right font-semibold tabular-nums">
                        {currency(categoryTotals[value])}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {total === 0 ? 0 : ((categoryTotals[value] / total) * 100).toFixed(1)}%
                      </td>
                      <td
                        className={`px-2 py-2 text-center ${change >= 0 ? 'text-success' : 'text-danger'}`}
                      >
                        {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  )
}
