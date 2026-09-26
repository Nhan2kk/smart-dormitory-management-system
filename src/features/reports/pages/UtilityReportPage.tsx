import {
  AlertTriangle,
  Banknote,
  Download,
  Droplets,
  ReceiptText,
  RotateCcw,
  Search,
  WalletCards,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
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
import { Button, Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type { UtilityRoomReading } from '../../../common/types'

// No utility report API is connected yet; never display generated client-side readings.
const reportRows: UtilityRoomReading[] = []
const UTILITY_BUILDINGS: string[] = []
const UTILITY_FLOORS: number[] = []

const electricityUsage = (row: UtilityRoomReading) =>
  row.currentElectricity - row.previousElectricity
const waterUsage = (row: UtilityRoomReading) => row.currentWater - row.previousWater
const totalCost = (row: UtilityRoomReading) => row.electricityCost + row.waterCost + row.serviceFee

function UtilityMetricCard({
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
    <article className="border-app-border bg-surface flex min-h-20 items-center gap-3 rounded-xl border p-3">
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
          reportRows.filter(
            (row) =>
              (building === 'all' || row.building === building) &&
              (floor === 'all' || row.floor === Number(floor)),
          ).map((row) => row.room),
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
  const paginatedRows = tableRows.slice((safePage - 1) * pageSize, safePage * pageSize)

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

  const resetFilters = () => {
    setMonth('6')
    setBuilding('all')
    setFloor('all')
    setRoom('all')
    setPaymentStatus('all')
    setKeyword('')
    setOnlyAnomalies(false)
    setPage(1)
  }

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

      <div className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 sm:grid-cols-2 xl:grid-cols-[repeat(5,minmax(135px,1fr))_auto]">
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
        <Dropdown
          value={building}
          onChange={(value) => {
            setBuilding(value)
            setRoom('all')
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('utilityReport.filters.allBuildings') },
            ...UTILITY_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
          ]}
        />
        <Dropdown
          value={floor}
          onChange={(value) => {
            setFloor(value)
            setRoom('all')
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('utilityReport.filters.allFloors') },
            ...UTILITY_FLOORS.map((value) => ({
              value: String(value),
              label: t('utilityReport.floorLabel', { floor: value }),
            })),
          ]}
        />
        <Dropdown
          value={room}
          onChange={(value) => {
            setRoom(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('utilityReport.filters.allRooms') },
            ...availableRooms.map((value) => ({ value, label: value })),
          ]}
        />
        <Dropdown
          value={paymentStatus}
          onChange={(value) => {
            setPaymentStatus(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('utilityReport.filters.allStatuses') },
            { value: 'paid', label: t('utilityReport.status.paid') },
            { value: 'unpaid', label: t('utilityReport.status.unpaid') },
          ]}
        />
        <Button variant="secondary" onClick={resetFilters}>
          <span className="flex items-center justify-center gap-2 whitespace-nowrap">
            <RotateCcw size={15} /> {t('utilityReport.filters.reset')}
          </span>
        </Button>
      </div>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <UtilityMetricCard
          icon={Zap}
          label={t('utilityReport.metrics.electricity')}
          value={`${formatNumber.format(totalElectricity)} kWh`}
          note={t('utilityReport.metrics.selectedPeriod')}
          tone="soft-primary"
        />
        <UtilityMetricCard
          icon={Droplets}
          label={t('utilityReport.metrics.water')}
          value={`${formatNumber.format(totalWater)} m³`}
          note={t('utilityReport.metrics.selectedPeriod')}
          tone="soft-secondary"
        />
        <UtilityMetricCard
          icon={Banknote}
          label={t('utilityReport.metrics.totalCost')}
          value={`${formatNumber.format(grandTotal)} ${t('utilityReport.currency')}`}
          note={t('utilityReport.metrics.electricityWaterService')}
          tone="soft-warning"
        />
        <UtilityMetricCard
          icon={WalletCards}
          label={t('utilityReport.metrics.collected')}
          value={`${formatNumber.format(collected)} ${t('utilityReport.currency')}`}
          note={`${collectedRate}%`}
          tone="soft-success"
        />
        <UtilityMetricCard
          icon={ReceiptText}
          label={t('utilityReport.metrics.outstanding')}
          value={`${formatNumber.format(outstanding)} ${t('utilityReport.currency')}`}
          note={`${Number((100 - collectedRate).toFixed(1))}%`}
          tone="soft-danger"
        />
      </div>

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
            <label className="focus-group border-app-border bg-surface flex max-w-xs min-w-[180px] flex-1 items-center rounded-lg border px-3">
              <Search className="text-app-muted shrink-0" size={15} />
              <input
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value)
                  setPage(1)
                }}
                placeholder={t('utilityReport.filters.searchRoom')}
                className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
              />
            </label>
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

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1700px] table-fixed whitespace-nowrap">
            <colgroup>
              <col className="w-[65px]" />
              <col className="w-[100px]" />
              <col className="w-[100px]" />
              <col className="w-[80px]" />
              <col className="w-[140px]" />
              <col className="w-[140px]" />
              <col className="w-[130px]" />
              <col className="w-[140px]" />
              <col className="w-[140px]" />
              <col className="w-[125px]" />
              <col className="w-[140px]" />
              <col className="w-[150px]" />
              <col className="w-[140px]" />
            </colgroup>
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2.5 font-semibold">{t('common.sequenceNumber')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.room')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.building')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.floor')}</th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('utilityReport.table.previousElectricity')}
                </th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('utilityReport.table.currentElectricity')}
                </th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('utilityReport.table.electricityUsage')}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.compared')}</th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('utilityReport.table.previousWater')}
                </th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('utilityReport.table.currentWater')}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.waterUsage')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.amount')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('utilityReport.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-app-muted py-10 text-center">
                    {t('utilityReport.table.empty')}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, index) => {
                  const change = getChange(row)
                  return (
                    <tr key={row.id} className="hover:bg-secondary/10">
                      <td data-column="index" className="text-app-muted px-3 py-2.5">
                        {(safePage - 1) * pageSize + index + 1}
                      </td>
                      <td className="text-app px-3 py-2.5 text-center font-semibold">{row.room}</td>
                      <td className="px-3 py-2.5 text-center">{displayBuilding(row.building)}</td>
                      <td className="px-3 py-2.5 text-center">{row.floor}</td>
                      <td className="px-3 py-2.5 text-center">
                        {formatNumber.format(row.previousElectricity)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {formatNumber.format(row.currentElectricity)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold">
                        {formatNumber.format(electricityUsage(row))}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${Math.abs(change) >= 30 ? 'text-danger' : change >= 0 ? 'text-success' : 'text-app-muted'}`}
                      >
                        {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {formatNumber.format(row.previousWater)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {formatNumber.format(row.currentWater)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold">
                        {formatNumber.format(waterUsage(row))}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold">
                        {formatNumber.format(totalCost(row))} {t('utilityReport.currency')}
                      </td>
                      <td data-column="status" className="px-3 py-2.5">
                        <span
                          className={`${row.paymentStatus === 'paid' ? 'soft-success' : 'soft-danger'} status-badge`}
                        >
                          {t(`utilityReport.status.${row.paymentStatus}`)}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={tableRows.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
          />
        </div>
      </article>
    </section>
  )
}
