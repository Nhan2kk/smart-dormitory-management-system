import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { AlertTriangle, Banknote, Droplets, ReceiptText, WalletCards, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import { UtilityReportTable } from '../components/UtilityReportTable'
import { useUtilityReport } from '../hooks/useUtilityReport'
import { electricityChange, electricityUsage, totalCost, waterUsage } from '../utils'
import type { UtilityRoomReading } from '../../../common/types'

/** Mức thay đổi điện tiêu thụ (%) so với kỳ trước được coi là bất thường. */
const ANOMALY_THRESHOLD = 30
const TREND_MONTHS = 6

const isAnomaly = (row: UtilityRoomReading) => {
  const change = electricityChange(row)
  return change !== null && Math.abs(change) >= ANOMALY_THRESHOLD
}
const uniqueSorted = (values: string[]) =>
  Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  )

type ReportFilters = { building: string; floor: string; room: string; paymentStatus: string }

export function UtilityReportPage() {
  const { t, i18n } = useTranslation()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(String(today.getMonth() + 1))
  const [building, setBuilding] = useState('all')
  const [floor, setFloor] = useState('all')
  const [room, setRoom] = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [onlyAnomalies, setOnlyAnomalies] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatNumber = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const displayBuilding = (value: string) =>
    value ? t('utilityReport.buildingLabel', { name: value.replace(/^Tòa\s+/i, '') }) : '—'
  const { data, loading, reload } = useUtilityReport(year)
  const reportRows = data.rows
  const yearOptions = data.availableYears.includes(year)
    ? data.availableYears
    : [year, ...data.availableYears].sort((a, b) => b - a)
  const buildings = useMemo(() => uniqueSorted(reportRows.map((row) => row.building)), [reportRows])
  const floors = useMemo(
    () =>
      uniqueSorted(
        reportRows
          .filter((row) => building === 'all' || row.building === building)
          .map((row) => row.floor),
      ),
    [building, reportRows],
  )

  const availableRooms = useMemo(
    () =>
      Array.from(
        new Set(
          reportRows
            .filter(
              (row) =>
                (building === 'all' || row.building === building) &&
                (floor === 'all' || row.floor === floor),
            )
            .map((row) => row.room),
        ),
      ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [building, floor, reportRows],
  )

  const matchesScope = (row: UtilityRoomReading) =>
    (building === 'all' || row.building === building) &&
    (floor === 'all' || row.floor === floor) &&
    (room === 'all' || row.room === room) &&
    (paymentStatus === 'all' || row.paymentStatus === paymentStatus)

  const scopeRows = reportRows.filter((row) => row.month === Number(month) && matchesScope(row))

  const anomalyCount = scopeRows.filter(isAnomaly).length
  const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
  const tableRows = scopeRows.filter(
    (row) =>
      (!normalizedKeyword || row.room.toLocaleLowerCase(locale).includes(normalizedKeyword)) &&
      (!onlyAnomalies || isAnomaly(row)),
  )
  const safePage = Math.min(page, Math.max(1, Math.ceil(tableRows.length / pageSize)))

  const totalElectricity = scopeRows.reduce((total, row) => total + electricityUsage(row), 0)
  const totalWater = scopeRows.reduce((total, row) => total + waterUsage(row), 0)
  const grandTotal = scopeRows.reduce((total, row) => total + totalCost(row), 0)
  const collected = scopeRows
    .filter((row) => row.paymentStatus === 'paid')
    .reduce((total, row) => total + totalCost(row), 0)
  const outstanding = grandTotal - collected
  const collectedRate = grandTotal === 0 ? 0 : Number(((collected / grandTotal) * 100).toFixed(1))

  const trendLength = Math.min(TREND_MONTHS, Number(month))
  const trendMonths = Array.from(
    { length: trendLength },
    (_, index) => Number(month) - trendLength + index + 1,
  )
  const trendData = trendMonths.map((itemMonth) => {
    const rows = reportRows.filter((row) => row.month === itemMonth && matchesScope(row))
    return {
      month: t('utilityReport.shortMonth', { month: itemMonth }),
      electricity: rows.reduce((total, row) => total + electricityUsage(row), 0),
      water: rows.reduce((total, row) => total + waterUsage(row), 0),
    }
  })

  const electricityTotal = scopeRows.reduce((total, row) => total + row.electricityCost, 0)
  const waterTotal = scopeRows.reduce((total, row) => total + row.waterCost, 0)
  const serviceTotal = scopeRows.reduce((total, row) => total + row.serviceFee, 0)
  const expenseData = [
    { key: 'electricity', value: electricityTotal, className: 'fill-primary' },
    { key: 'water', value: waterTotal, className: 'fill-secondary' },
    // Hóa đơn điện nước phòng hiện chưa có phí dịch vụ; chỉ hiện khi có phát sinh.
    ...(serviceTotal > 0
      ? [{ key: 'service', value: serviceTotal, className: 'fill-warning' }]
      : []),
  ]

  const advancedFilters: ReportFilters = { building, floor, room, paymentStatus }
  const defaultAdvancedFilters: ReportFilters = {
    building: 'all',
    floor: 'all',
    room: 'all',
    paymentStatus: 'all',
  }
  const advancedFilterOptions: Record<
    keyof ReportFilters,
    Array<{ value: string; label: string }>
  > = {
    building: [
      { value: 'all', label: t('utilityReport.filters.allBuildings') },
      ...buildings.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    floor: [
      { value: 'all', label: t('utilityReport.filters.allFloors') },
      ...floors.map((value) => ({ value, label: value })),
    ],
    room: [
      { value: 'all', label: t('utilityReport.filters.allRooms') },
      ...availableRooms.map((value) => ({ value, label: value })),
    ],
    paymentStatus: [
      { value: 'all', label: t('utilityReport.filters.allStatuses') },
      { value: 'paid', label: t('utilityReport.status.paid') },
      { value: 'unpaid', label: t('utilityReport.status.unpaid') },
      { value: 'overdue', label: t('utilityReport.status.overdue') },
    ],
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityReport.title')}</h1>
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.REPORT_UTILITY_EXPORT}>
            <ExportButton tableId="reports.utility" variant="secondary" />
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
          placeholder={t('utilityReport.filters.searchRoom')}
          leading={
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown
                value={String(year)}
                onChange={(value) => {
                  setYear(Number(value))
                  setBuilding('all')
                  setFloor('all')
                  setRoom('all')
                  setPage(1)
                }}
                options={yearOptions.map((value) => ({
                  value: String(value),
                  label: t('utilityReport.year', { year: value }),
                }))}
              />
              <Dropdown
                value={month}
                onChange={(value) => {
                  setMonth(value)
                  setPage(1)
                }}
                options={Array.from({ length: 12 }, (_, index) => ({
                  value: String(index + 1),
                  label: t('utilityReport.month', { month: index + 1, year }),
                }))}
              />
            </div>
          }
          filters={advancedFilters}
          defaultFilters={defaultAdvancedFilters}
          onApply={(next) => {
            setBuilding(next.building as typeof building)
            setFloor(next.floor as typeof floor)
            setRoom(next.room as typeof room)
            setPaymentStatus(next.paymentStatus as typeof paymentStatus)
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
                label={t('searchToolbar.fields.floor')}
                value={draft.floor}
                onChange={(value) => setField('floor', value)}
                options={advancedFilterOptions.floor}
              />
              <SearchSelect
                label={t('searchToolbar.fields.room')}
                value={draft.room}
                onChange={(value) => setField('room', value)}
                options={advancedFilterOptions.room}
              />
              <SearchSelect
                label={t('searchToolbar.fields.paymentStatus')}
                value={draft.paymentStatus}
                onChange={(value) => setField('paymentStatus', value)}
                options={advancedFilterOptions.paymentStatus}
              />
            </>
          )}
        />
      </section>

      <StatCardGrid count={5}>
        <StatCard
          size="sm"
          icon={Zap}
          label={t('utilityReport.metrics.electricity')}
          value={`${formatNumber.format(totalElectricity)} kWh`}
          note={{ text: t('utilityReport.metrics.selectedPeriod') }}
          tone="blue"
        />
        <StatCard
          size="sm"
          icon={Droplets}
          label={t('utilityReport.metrics.water')}
          value={`${formatNumber.format(totalWater)} m³`}
          note={{ text: t('utilityReport.metrics.selectedPeriod') }}
          tone="blue"
        />
        <StatCard
          size="sm"
          icon={Banknote}
          label={t('utilityReport.metrics.totalCost')}
          value={`${formatNumber.format(grandTotal)} ${t('utilityReport.currency')}`}
          note={{ text: t('utilityReport.metrics.electricityWaterService') }}
          tone="orange"
        />
        <StatCard
          size="sm"
          icon={WalletCards}
          label={t('utilityReport.metrics.collected')}
          value={`${formatNumber.format(collected)} ${t('utilityReport.currency')}`}
          note={{ text: `${collectedRate}%` }}
          tone="green"
        />
        <StatCard
          size="sm"
          icon={ReceiptText}
          label={t('utilityReport.metrics.outstanding')}
          value={`${formatNumber.format(outstanding)} ${t('utilityReport.currency')}`}
          note={{
            text: `${grandTotal === 0 ? 0 : Number((100 - collectedRate).toFixed(1))}%`,
          }}
          tone="red"
        />
      </StatCardGrid>

      <div className="grid shrink-0 gap-3 xl:min-h-[190px] xl:flex-[0.9_1_0%] xl:shrink xl:grid-cols-12">
        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-8 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('utilityReport.charts.trend')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 15, left: -15, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis
                  yAxisId="electricity"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  yAxisId="water"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  cursor={false}
                  content={({ active, label, payload }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div className="border-app-border bg-surface min-w-52 rounded-lg border p-3 shadow-lg">
                        <p className="text-app mb-2 font-semibold">{label}</p>
                        <div className="space-y-1.5">
                          {[
                            {
                              key: 'electricity',
                              label: t('utilityReport.metrics.electricity'),
                              marker: 'bg-primary',
                              unit: 'kWh',
                            },
                            {
                              key: 'water',
                              label: t('utilityReport.metrics.water'),
                              marker: 'bg-secondary',
                              unit: 'm³',
                            },
                          ].map((series) => {
                            const item = payload.find((entry) => entry.dataKey === series.key)
                            return (
                              <div
                                key={series.key}
                                className="flex items-center justify-between gap-4"
                              >
                                <span className="text-app flex items-center gap-2">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${series.marker}`}
                                  />
                                  {series.label}
                                </span>
                                <strong className="text-app font-semibold">
                                  {formatNumber.format(Number(item?.value ?? 0))} {series.unit}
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
                  yAxisId="electricity"
                  dataKey="electricity"
                  name={t('utilityReport.metrics.electricity')}
                  className="!fill-primary"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  yAxisId="water"
                  dataKey="water"
                  name={t('utilityReport.metrics.water')}
                  className="!fill-secondary"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 items-center justify-center gap-5 pt-1">
            <span className="text-app flex items-center gap-1.5">
              <span className="bg-primary h-2.5 w-2.5 rounded-sm" />
              {t('utilityReport.metrics.electricity')}
            </span>
            <span className="text-app flex items-center gap-1.5">
              <span className="bg-secondary h-2.5 w-2.5 rounded-sm" />
              {t('utilityReport.metrics.water')}
            </span>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-4 xl:h-full">
          <h2 className="text-app text-sm font-semibold">
            {t('utilityReport.charts.expenseRatio')}
          </h2>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(150px,1fr)_auto] items-center">
            <div className="relative h-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseData}
                    dataKey="value"
                    innerRadius="58%"
                    outerRadius="82%"
                    stroke="none"
                  >
                    {expenseData.map((item) => (
                      <Cell key={item.key} className={item.className} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <strong className="text-app text-[22px] font-semibold">
                  {formatNumber.format(grandTotal)}
                </strong>
                <span className="text-app-muted">{t('utilityReport.metrics.totalCost')}</span>
              </div>
            </div>
            <div className="space-y-3 pr-2">
              {expenseData.map((item) => {
                const rate = grandTotal === 0 ? 0 : ((item.value / grandTotal) * 100).toFixed(1)
                return (
                  <div key={item.key} className="flex items-center justify-between gap-4">
                    <span className="text-app flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${item.className.replace('fill-', 'bg-')}`}
                      />
                      {t(`utilityReport.expenses.${item.key}`)}
                    </span>
                    <strong className="text-app font-semibold">{rate}%</strong>
                  </div>
                )
              })}
            </div>
          </div>
        </article>
      </div>

      <article className="border-app-border bg-surface flex min-h-[320px] shrink-0 flex-[1.1_1_0%] flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:shrink">
        <div className="border-app-border flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <h2 className="text-app shrink-0 text-sm font-semibold">
              {t('utilityReport.table.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setOnlyAnomalies((current) => !current)
              setPage(1)
            }}
            className={`${onlyAnomalies ? 'soft-danger' : 'border-app-border text-danger'} flex items-center gap-2 rounded-lg border px-3 py-2 font-medium`}
          >
            <AlertTriangle size={15} />
            {t('utilityReport.filters.anomalies', { count: anomalyCount })}
          </button>
        </div>

        <UtilityReportTable
          rows={tableRows}
          loading={loading}
          formatNumber={(value) => formatNumber.format(value)}
          displayBuilding={displayBuilding}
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
