import {
  AlertTriangle,
  Banknote,
  Download,
  Droplets,
  ReceiptText,
  WalletCards,
  Zap,
} from 'lucide-react'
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
import { useAppStore } from '../../../app/store'
import {
  Button,
  Dropdown,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { UtilityReportTable } from '../components/UtilityReportTable'
import { electricityUsage, totalCost, waterUsage } from '../utils'
import type { UtilityRoomReading } from '../../../common/types'

// No utility report API is connected yet; never display generated client-side readings.
const reportRows: UtilityRoomReading[] = []
const UTILITY_BUILDINGS: string[] = []
const UTILITY_FLOORS: number[] = []

type ReportFilters = { building: string; floor: string; room: string; paymentStatus: string }

export function UtilityReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [month, setMonth] = useState('6')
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
    t('utilityReport.buildingLabel', { name: value.replace('Tòa ', '') })

  const availableRooms = useMemo(
    () =>
      Array.from(
        new Set(
          reportRows
            .filter(
              (row) =>
                (building === 'all' || row.building === building) &&
                (floor === 'all' || row.floor === Number(floor)),
            )
            .map((row) => row.room),
        ),
      ).sort(),
    [building, floor],
  )

  const getPreviousUsage = (row: UtilityRoomReading) => {
    const previous = reportRows.find(
      (item) =>
        item.room === row.room &&
        item.month === Math.max(1, row.month - 1) &&
        item.year === row.year,
    )
    return previous ? electricityUsage(previous) : electricityUsage(row)
  }

  const getChange = (row: UtilityRoomReading) => {
    const previous = getPreviousUsage(row)
    return previous === 0
      ? 0
      : Number((((electricityUsage(row) - previous) / previous) * 100).toFixed(1))
  }

  const scopeRows = useMemo(
    () =>
      reportRows.filter(
        (row) =>
          row.month === Number(month) &&
          (building === 'all' || row.building === building) &&
          (floor === 'all' || row.floor === Number(floor)) &&
          (room === 'all' || row.room === room) &&
          (paymentStatus === 'all' || row.paymentStatus === paymentStatus),
      ),
    [building, floor, month, paymentStatus, room],
  )

  const anomalyCount = scopeRows.filter((row) => Math.abs(getChange(row)) >= 30).length
  const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
  const tableRows = scopeRows.filter(
    (row) =>
      (!normalizedKeyword || row.room.toLocaleLowerCase(locale).includes(normalizedKeyword)) &&
      (!onlyAnomalies || Math.abs(getChange(row)) >= 30),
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

  const trendMonths = Array.from(
    { length: Math.min(6, Number(month)) },
    (_, index) => Number(month) - Math.min(6, Number(month)) + index + 1,
  )
  const trendData = trendMonths.map((itemMonth) => {
    const rows = reportRows.filter(
      (row) =>
        row.month === itemMonth &&
        (building === 'all' || row.building === building) &&
        (floor === 'all' || row.floor === Number(floor)) &&
        (room === 'all' || row.room === room) &&
        (paymentStatus === 'all' || row.paymentStatus === paymentStatus),
    )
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
    { key: 'service', value: serviceTotal, className: 'fill-warning' },
  ]

  const exportReport = () => {
    const csv = [
      [
        t('utilityReport.table.room'),
        t('utilityReport.table.building'),
        t('utilityReport.table.floor'),
        t('utilityReport.table.electricityUsage'),
        t('utilityReport.table.waterUsage'),
        t('utilityReport.table.amount'),
        t('utilityReport.table.status'),
      ].join(','),
      ...tableRows.map((row) =>
        [
          row.room,
          displayBuilding(row.building),
          row.floor,
          electricityUsage(row),
          waterUsage(row),
          totalCost(row),
          t(`utilityReport.status.${row.paymentStatus}`),
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `utility-report-2026-${month}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('utilityReport.messages.exported'), 'success')
  }

  if (reportRows.length === 0) {
    return (
      <section className="flex h-full flex-col gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityReport.title')}</h1>
        <div className="border-app-border bg-surface text-app-muted rounded-xl border p-8 text-center">
          {t('common.noData')}
        </div>
      </section>
    )
  }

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
      ...UTILITY_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    floor: [
      { value: 'all', label: t('utilityReport.filters.allFloors') },
      ...UTILITY_FLOORS.map((value) => ({
        value: String(value),
        label: t('utilityReport.floorLabel', { floor: value }),
      })),
    ],
    room: [
      { value: 'all', label: t('utilityReport.filters.allRooms') },
      ...availableRooms.map((value) => ({ value, label: value })),
    ],
    paymentStatus: [
      { value: 'all', label: t('utilityReport.filters.allStatuses') },
      { value: 'paid', label: t('utilityReport.status.paid') },
      { value: 'unpaid', label: t('utilityReport.status.unpaid') },
    ],
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityReport.title')}</h1>
        <PermissionGate permission={PERMISSIONS.REPORT_EXPORT}>
          <Button variant="secondary" onClick={exportReport}>
            <span className="flex items-center gap-2">
              <Download size={16} /> {t('utilityReport.export')}
            </span>
          </Button>
        </PermissionGate>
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
                value={month}
                onChange={(value) => {
                  setMonth(value)
                  setPage(1)
                }}
                options={Array.from({ length: 12 }, (_, index) => ({
                  value: String(index + 1),
                  label: t('utilityReport.month', { month: index + 1, year: 2026 }),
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
          note={{ text: `${Number((100 - collectedRate).toFixed(1))}%` }}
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
          formatNumber={(value) => formatNumber.format(value)}
          displayBuilding={displayBuilding}
          getChange={getChange}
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
