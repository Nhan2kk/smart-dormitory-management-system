import { Banknote, CheckCircle2, Clock3, Download, FileText, RotateCcw, Search } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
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
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type { DebtReportStatus } from '../../../common/types'
import {
  DEBT_REPORT_ACADEMIC_YEARS,
  DEBT_REPORT_BUILDINGS,
  DEBT_REPORT_CATEGORIES,
  MOCK_DEBT_REPORT,
} from '../../../mocks/debt-report.mock'

const STATUS_CLASS: Record<DebtReportStatus, string> = {
  overdue: 'soft-danger',
  reminder: 'soft-warning',
  new: 'soft-primary',
  paid: 'soft-success',
}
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

function DebtMetricCard({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: string
  note: string
  tone: string
}) {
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
        <p className="text-app-muted mt-1 truncate">{note}</p>
      </div>
    </article>
  )
}

export function DebtReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [academicYear, setAcademicYear] = useState('2025 - 2026')
  const [semester, setSemester] = useState('semester_2')
  const [building, setBuilding] = useState('all')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [fromMonth, setFromMonth] = useState('1')
  const [toMonth, setToMonth] = useState('6')
  const [keyword, setKeyword] = useState('')
  const [sortBy, setSortBy] = useState('overdue')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number) => `${formatter.format(value)} ${t('debtReport.currency')}`
  const displayBuilding = (value: string) =>
    t('debtReport.buildingLabel', { name: value.replace('Tòa ', '') })
  const startMonth = Math.min(Number(fromMonth), Number(toMonth))
  const endMonth = Math.max(Number(fromMonth), Number(toMonth))

  const scopeRows = useMemo(
    () =>
      MOCK_DEBT_REPORT.filter(
        (row) =>
          row.academicYear === academicYear &&
          row.semester === semester &&
          row.month >= startMonth &&
          row.month <= endMonth &&
          (building === 'all' || row.building === building) &&
          (category === 'all' || row.category === category) &&
          (status === 'all' || row.status === status),
      ),
    [academicYear, building, category, endMonth, semester, startMonth, status],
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
  const pageRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize)

  const totalByStatus = (value: DebtReportStatus) =>
    scopeRows.filter((row) => row.status === value).reduce((sum, row) => sum + row.amount, 0)
  const totalDebt = scopeRows
    .filter((row) => row.status !== 'paid')
    .reduce((sum, row) => sum + row.amount, 0)
  const overdueDebt = totalByStatus('overdue')
  const currentDebt = totalByStatus('reminder') + totalByStatus('new')
  const collected = totalByStatus('paid')

  const monthlyData = Array.from({ length: endMonth - startMonth + 1 }, (_, index) => {
    const month = startMonth + index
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

  const categoryData = DEBT_REPORT_CATEGORIES.map((value) => {
    const rows = scopeRows.filter((row) => row.category === value)
    const total = (statusValue: DebtReportStatus) =>
      rows.filter((row) => row.status === statusValue).reduce((sum, row) => sum + row.amount, 0)
    return {
      category: t(`revenueReport.categories.${value}`),
      current: total('new') + total('reminder'),
      overdue: total('overdue'),
    }
  })

  const resetFilters = () => {
    setAcademicYear('2025 - 2026')
    setSemester('semester_2')
    setBuilding('all')
    setCategory('all')
    setStatus('all')
    setFromMonth('1')
    setToMonth('6')
    setKeyword('')
    setSortBy('overdue')
    setPage(1)
  }

  const exportReport = () => {
    const csv = [
      [
        t('debtReport.table.studentCode'),
        t('debtReport.table.student'),
        t('debtReport.table.room'),
        t('debtReport.table.category'),
        t('debtReport.table.amount'),
        t('debtReport.table.status'),
      ].join(','),
      ...sortedRows.map((row) =>
        [
          row.studentCode,
          row.studentName,
          row.room,
          t(`revenueReport.categories.${row.category}`),
          row.amount,
          t(`debtReport.status.${row.status}`),
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `debt-report-${academicYear.replaceAll(' ', '')}-${startMonth}-${endMonth}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('debtReport.messages.exported'), 'success')
  }

  const monthOptions = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: t('debtReport.month', { month: index + 1 }),
  }))

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('debtReport.title')}</h1>
        <PermissionGate permission={PERMISSIONS.REPORT_EXPORT}>
          <Button variant="secondary" onClick={exportReport}>
            <span className="flex items-center gap-2">
              <Download size={16} /> {t('debtReport.export')}
            </span>
          </Button>
        </PermissionGate>
      </header>

      <div className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-[150px_140px_150px_165px_165px_140px_140px_auto]">
        <Dropdown
          value={academicYear}
          onChange={(value) => {
            setAcademicYear(value)
            setPage(1)
          }}
          options={DEBT_REPORT_ACADEMIC_YEARS.map((value) => ({ value, label: value }))}
        />
        <Dropdown
          value={semester}
          onChange={(value) => {
            setSemester(value)
            setPage(1)
          }}
          options={['semester_1', 'semester_2'].map((value) => ({
            value,
            label: t(`revenueReport.semesters.${value}`),
          }))}
        />
        <Dropdown
          value={building}
          onChange={(value) => {
            setBuilding(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('debtReport.filters.allBuildings') },
            ...DEBT_REPORT_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
          ]}
        />
        <Dropdown
          value={category}
          onChange={(value) => {
            setCategory(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('debtReport.filters.allCategories') },
            ...DEBT_REPORT_CATEGORIES.map((value) => ({
              value,
              label: t(`revenueReport.categories.${value}`),
            })),
          ]}
        />
        <Dropdown
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('debtReport.filters.allStatuses') },
            ...(['overdue', 'reminder', 'new', 'paid'] as const).map((value) => ({
              value,
              label: t(`debtReport.status.${value}`),
            })),
          ]}
        />
        <Dropdown
          value={fromMonth}
          onChange={(value) => {
            setFromMonth(value)
            setPage(1)
          }}
          options={monthOptions.map((item) => ({
            ...item,
            label: `${t('debtReport.filters.from')} ${item.label}`,
          }))}
        />
        <Dropdown
          value={toMonth}
          onChange={(value) => {
            setToMonth(value)
            setPage(1)
          }}
          options={monthOptions.map((item) => ({
            ...item,
            label: `${t('debtReport.filters.to')} ${item.label}`,
          }))}
        />
        <Button variant="secondary" onClick={resetFilters}>
          <span className="flex items-center justify-center gap-2 whitespace-nowrap">
            <RotateCcw size={15} /> {t('debtReport.filters.reset')}
          </span>
        </Button>
      </div>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DebtMetricCard
          icon={Banknote}
          label={t('debtReport.metrics.totalDebt')}
          value={currency(totalDebt)}
          note={t('debtReport.metrics.unpaidTotal')}
          tone="soft-danger"
        />
        <DebtMetricCard
          icon={Clock3}
          label={t('debtReport.metrics.overdue')}
          value={currency(overdueDebt)}
          note={t('debtReport.metrics.needsAction')}
          tone="soft-warning"
        />
        <DebtMetricCard
          icon={FileText}
          label={t('debtReport.metrics.current')}
          value={currency(currentDebt)}
          note={t('debtReport.metrics.notDue')}
          tone="soft-primary"
        />
        <DebtMetricCard
          icon={CheckCircle2}
          label={t('debtReport.metrics.collected')}
          value={currency(collected)}
          note={t('debtReport.metrics.selectedPeriod')}
          tone="soft-success"
        />
      </div>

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
          <label className="focus-group border-app-border bg-surface flex min-w-[250px] items-center rounded-lg border px-3">
            <Search size={15} className="text-app-muted shrink-0" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('debtReport.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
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
        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1250px] table-fixed whitespace-nowrap">
            <colgroup>
              <col className="w-[60px]" />
              <col className="w-[120px]" />
              <col className="w-[180px]" />
              <col className="w-[100px]" />
              <col className="w-[150px]" />
              <col className="w-[140px]" />
              <col className="w-[130px]" />
              <col className="w-[130px]" />
              <col className="w-[110px]" />
              <col className="w-[140px]" />
            </colgroup>
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2 font-semibold">{t('common.sequenceNumber')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.studentCode')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.student')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.room')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.category')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.amount')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.issuedDate')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.dueDate')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.overdue')}</th>
                <th className="px-3 py-2 font-semibold">{t('debtReport.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-app-muted py-10 text-center">
                    {t('debtReport.table.empty')}
                  </td>
                </tr>
              ) : (
                pageRows.map((row, index) => (
                  <tr key={row.id} className="hover:bg-secondary/10">
                    <td data-column="index" className="text-app-muted px-3 py-2">
                      {(safePage - 1) * pageSize + index + 1}
                    </td>
                    <td className="px-3 py-2 text-center font-semibold">{row.studentCode}</td>
                    <td className="px-3 py-2">{row.studentName}</td>
                    <td className="px-3 py-2 text-center">{row.room}</td>
                    <td className="px-3 py-2">{t(`revenueReport.categories.${row.category}`)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{currency(row.amount)}</td>
                    <td className="px-3 py-2 text-center">{row.issuedDate}</td>
                    <td className="px-3 py-2 text-center">{row.dueDate}</td>
                    <td
                      className={`px-3 py-2 text-center ${row.overdueDays > 0 ? 'text-danger' : 'text-app-muted'}`}
                    >
                      {row.overdueDays > 0
                        ? t('debtReport.overdueDays', { count: row.overdueDays })
                        : '—'}
                    </td>
                    <td data-column="status" className="px-3 py-2">
                      <span className={`${STATUS_CLASS[row.status]} status-badge`}>
                        {t(`debtReport.status.${row.status}`)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={sortedRows.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
          />
        </div>
      </article>
    </section>
  )
}
