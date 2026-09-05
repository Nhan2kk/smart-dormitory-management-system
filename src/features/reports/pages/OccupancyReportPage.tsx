import { BedDouble, Building2, Download, DoorOpen, Gauge, RotateCcw, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type {
  OccupancyBuildingSummary,
  OccupancyRoomType,
  OccupancySnapshot,
} from '../../../common/types'
import {
  MOCK_OCCUPANCY_REPORT,
  OCCUPANCY_ACADEMIC_YEARS,
  OCCUPANCY_BUILDINGS,
  OCCUPANCY_ROOM_TYPES,
} from '../../../mocks/occupancy-report.mock'

const PAGE_SIZE = 4

const sum = (rows: OccupancySnapshot[], key: 'totalRooms' | 'totalBeds' | 'occupiedBeds') =>
  rows.reduce((total, row) => total + row[key], 0)

const getRate = (occupied: number, total: number) =>
  total === 0 ? 0 : Number(((occupied / total) * 100).toFixed(1))

function MetricCard({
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
      <div className="min-w-0">
        <h2 className="text-app-muted text-sm font-semibold">{label}</h2>
        <strong className="text-app mt-1 block text-[22px] leading-none font-semibold">
          {value}
        </strong>
        <p className="text-app-muted mt-1 truncate text-[13px]">{note}</p>
      </div>
    </article>
  )
}

export function OccupancyReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [academicYear, setAcademicYear] = useState('2025 - 2026')
  const [semester, setSemester] = useState('semester_2')
  const [building, setBuilding] = useState('all')
  const [roomType, setRoomType] = useState('all')
  const [month, setMonth] = useState('6')
  const [page, setPage] = useState(1)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale])

  const displayBuilding = (value: string) =>
    t('occupancyReport.buildingLabel', { name: value.replace('Tòa ', '') })
  const displayRoomType = (value: OccupancyRoomType) => t(`occupancyReport.roomTypes.${value}`)

  const trendScope = useMemo(
    () =>
      MOCK_OCCUPANCY_REPORT.filter(
        (row) =>
          row.academicYear === academicYear &&
          row.semester === semester &&
          (building === 'all' || row.building === building) &&
          (roomType === 'all' || row.roomType === roomType),
      ),
    [academicYear, building, roomType, semester],
  )

  const currentRows = useMemo(
    () => trendScope.filter((row) => row.month === Number(month)),
    [month, trendScope],
  )

  const previousYear = academicYear === '2025 - 2026' ? '2024 - 2025' : '2023 - 2024'
  const previousRows = useMemo(
    () =>
      MOCK_OCCUPANCY_REPORT.filter(
        (row) =>
          row.academicYear === previousYear &&
          row.semester === semester &&
          row.month === Number(month) &&
          (building === 'all' || row.building === building) &&
          (roomType === 'all' || row.roomType === roomType),
      ),
    [building, month, previousYear, roomType, semester],
  )

  const totalRooms = sum(currentRows, 'totalRooms')
  const totalBeds = sum(currentRows, 'totalBeds')
  const occupiedBeds = sum(currentRows, 'occupiedBeds')
  const vacantBeds = totalBeds - occupiedBeds
  const occupancyRate = getRate(occupiedBeds, totalBeds)
  const previousRate = getRate(sum(previousRows, 'occupiedBeds'), sum(previousRows, 'totalBeds'))
  const rateChange = Number((occupancyRate - previousRate).toFixed(1))

  const trendData = Array.from({ length: 12 }, (_, index) => {
    const currentMonth = index + 1
    const rows = trendScope.filter((row) => row.month === currentMonth)
    const previous = MOCK_OCCUPANCY_REPORT.filter(
      (row) =>
        row.academicYear === previousYear &&
        row.semester === semester &&
        row.month === currentMonth &&
        (building === 'all' || row.building === building) &&
        (roomType === 'all' || row.roomType === roomType),
    )
    return {
      month: t('occupancyReport.shortMonth', { month: currentMonth }),
      current: getRate(sum(rows, 'occupiedBeds'), sum(rows, 'totalBeds')),
      previous: getRate(sum(previous, 'occupiedBeds'), sum(previous, 'totalBeds')),
      vacantDays: Math.max(
        1,
        Math.round((100 - getRate(sum(rows, 'occupiedBeds'), sum(rows, 'totalBeds'))) / 1.25),
      ),
    }
  })

  const previousByBuilding = (buildingName: string) => {
    const rows = previousRows.filter((row) => row.building === buildingName)
    return getRate(sum(rows, 'occupiedBeds'), sum(rows, 'totalBeds'))
  }

  const buildingSummary: OccupancyBuildingSummary[] = OCCUPANCY_BUILDINGS.filter(
    (item) => building === 'all' || item === building,
  ).map((item) => {
    const rows = currentRows.filter((row) => row.building === item)
    const beds = sum(rows, 'totalBeds')
    const occupied = sum(rows, 'occupiedBeds')
    return {
      building: item,
      totalRooms: sum(rows, 'totalRooms'),
      totalBeds: beds,
      occupiedBeds: occupied,
      vacantBeds: beds - occupied,
      occupancyRate: getRate(occupied, beds),
      previousRate: previousByBuilding(item),
    }
  })

  const roomTypeData = OCCUPANCY_ROOM_TYPES.filter(
    (item) => roomType === 'all' || item === roomType,
  ).map((item) => {
    const rows = currentRows.filter((row) => row.roomType === item)
    return {
      name: displayRoomType(item),
      occupancy: getRate(sum(rows, 'occupiedBeds'), sum(rows, 'totalBeds')),
      occupied: sum(rows, 'occupiedBeds'),
      total: sum(rows, 'totalBeds'),
    }
  })

  const comparisonData = buildingSummary.map((item) => ({
    building: displayBuilding(item.building),
    previous: item.previousRate,
    current: item.occupancyRate,
  }))

  const resetFilters = () => {
    setAcademicYear('2025 - 2026')
    setSemester('semester_2')
    setBuilding('all')
    setRoomType('all')
    setMonth('6')
    setPage(1)
  }

  const exportReport = () => {
    const headers = [
      t('occupancyReport.table.building'),
      t('occupancyReport.table.totalRooms'),
      t('occupancyReport.table.totalBeds'),
      t('occupancyReport.table.occupied'),
      t('occupancyReport.table.vacant'),
      t('occupancyReport.table.occupancy'),
    ]
    const csv = [
      headers.join(','),
      ...buildingSummary.map((item) =>
        [
          displayBuilding(item.building),
          item.totalRooms,
          item.totalBeds,
          item.occupiedBeds,
          item.vacantBeds,
          `${item.occupancyRate}%`,
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `occupancy-report-${academicYear.replaceAll(' ', '')}-${month}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('occupancyReport.messages.exported'), 'success')
  }

  const paginatedBuildings = buildingSummary.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('occupancyReport.title')}</h1>
        <Button variant="secondary" onClick={exportReport}>
          <span className="flex items-center gap-2">
            <Download size={16} /> {t('occupancyReport.export')}
          </span>
        </Button>
      </header>

      <div className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 sm:grid-cols-2 xl:grid-cols-[repeat(5,minmax(130px,1fr))_auto]">
        <Dropdown
          value={academicYear}
          onChange={(value) => {
            setAcademicYear(value)
            setPage(1)
          }}
          options={OCCUPANCY_ACADEMIC_YEARS.map((value) => ({
            value,
            label: `${t('occupancyReport.filters.academicYear')}: ${value}`,
          }))}
        />
        <Dropdown
          value={semester}
          onChange={(value) => {
            setSemester(value)
            setPage(1)
          }}
          options={['semester_1', 'semester_2'].map((value) => ({
            value,
            label: t(`occupancyReport.semesters.${value}`),
          }))}
        />
        <Dropdown
          value={building}
          onChange={(value) => {
            setBuilding(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('occupancyReport.filters.allBuildings') },
            ...OCCUPANCY_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
          ]}
        />
        <Dropdown
          value={roomType}
          onChange={(value) => {
            setRoomType(value)
            setPage(1)
          }}
          options={[
            { value: 'all', label: t('occupancyReport.filters.allRoomTypes') },
            ...OCCUPANCY_ROOM_TYPES.map((value) => ({
              value,
              label: displayRoomType(value),
            })),
          ]}
        />
        <Dropdown
          value={month}
          onChange={(value) => {
            setMonth(value)
            setPage(1)
          }}
          options={Array.from({ length: 12 }, (_, index) => ({
            value: String(index + 1),
            label: t('occupancyReport.month', { month: index + 1 }),
          }))}
        />
        <Button variant="secondary" onClick={resetFilters}>
          <span className="flex items-center justify-center gap-2 whitespace-nowrap">
            <RotateCcw size={15} /> {t('occupancyReport.filters.reset')}
          </span>
        </Button>
      </div>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          icon={Gauge}
          label={t('occupancyReport.metrics.currentOccupancy')}
          value={`${occupancyRate}%`}
          note={t('occupancyReport.metrics.comparedWithPrevious', {
            value: `${rateChange >= 0 ? '+' : ''}${rateChange}%`,
          })}
          tone="soft-success"
        />
        <MetricCard
          icon={BedDouble}
          label={t('occupancyReport.metrics.totalBeds')}
          value={numberFormatter.format(totalBeds)}
          note={t('occupancyReport.metrics.inSelectedScope')}
          tone="soft-primary"
        />
        <MetricCard
          icon={Users}
          label={t('occupancyReport.metrics.occupied')}
          value={numberFormatter.format(occupiedBeds)}
          note={`${occupancyRate}%`}
          tone="soft-success"
        />
        <MetricCard
          icon={DoorOpen}
          label={t('occupancyReport.metrics.vacant')}
          value={numberFormatter.format(vacantBeds)}
          note={`${Number((100 - occupancyRate).toFixed(1))}%`}
          tone="soft-warning"
        />
        <MetricCard
          icon={Building2}
          label={t('occupancyReport.metrics.totalRooms')}
          value={numberFormatter.format(totalRooms)}
          note={t('occupancyReport.metrics.roomsInScope')}
          tone="soft-accent"
        />
      </div>

      <div className="grid shrink-0 gap-3 xl:grid-cols-12">
        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-8">
          <h2 className="text-app text-sm font-semibold">{t('occupancyReport.charts.trend')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  unit="%"
                />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name={previousYear}
                  className="stroke-secondary"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="current"
                  name={academicYear}
                  className="stroke-primary"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-4">
          <h2 className="text-app text-sm font-semibold">
            {t('occupancyReport.charts.byBuilding')}
          </h2>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(150px,1fr)_auto] items-center">
            <div className="relative h-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={buildingSummary}
                    dataKey="occupiedBeds"
                    innerRadius="58%"
                    outerRadius="82%"
                    stroke="none"
                  >
                    {buildingSummary.map((item, index) => (
                      <Cell
                        key={item.building}
                        className={
                          ['fill-primary', 'fill-secondary', 'fill-warning', 'fill-accent'][index]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <strong className="text-app text-[22px] font-semibold">{occupancyRate}%</strong>
                <span className="text-app-muted">{t('occupancyReport.charts.overall')}</span>
              </div>
            </div>
            <div className="space-y-2 pr-2">
              {buildingSummary.map((item, index) => (
                <div key={item.building} className="flex items-center justify-between gap-4">
                  <span className="text-app-muted flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${['bg-primary', 'bg-secondary', 'bg-warning', 'bg-accent'][index]}`}
                    />
                    {displayBuilding(item.building)}
                  </span>
                  <strong className="text-app font-semibold">{item.occupancyRate}%</strong>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>

      <div className="grid shrink-0 gap-3 xl:grid-cols-3">
        <article className="border-app-border bg-surface flex h-[220px] flex-col rounded-xl border p-3">
          <h2 className="text-app text-sm font-semibold">
            {t('occupancyReport.charts.byRoomType')}
          </h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={roomTypeData}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid
                  horizontal={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={92}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar
                  dataKey="occupancy"
                  name={t('occupancyReport.table.occupancy')}
                  className="fill-primary"
                  radius={[0, 5, 5, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[220px] flex-col rounded-xl border p-3">
          <h2 className="text-app text-sm font-semibold">
            {t('occupancyReport.charts.comparison')}
          </h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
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
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="previous"
                  name={previousYear}
                  className="fill-secondary"
                  radius={[4, 4, 0, 0]}
                  barSize={15}
                />
                <Bar
                  dataKey="current"
                  name={academicYear}
                  className="fill-success"
                  radius={[4, 4, 0, 0]}
                  barSize={15}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[220px] flex-col rounded-xl border p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-app text-sm font-semibold">
                {t('occupancyReport.charts.vacantTime')}
              </h2>
              <strong className="text-app mt-2 block text-[22px] font-semibold">
                {trendData[Number(month) - 1]?.vacantDays ?? 0} {t('occupancyReport.days')}
              </strong>
            </div>
            <span className={`${rateChange >= 0 ? 'soft-success' : 'soft-danger'} status-badge`}>
              {rateChange >= 0 ? '↑' : '↓'} {Math.abs(rateChange)}%
            </span>
          </div>
          <div className="mt-1 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="vacantDays"
                  name={t('occupancyReport.days')}
                  className="stroke-primary"
                  strokeWidth={2.5}
                  dot={{ r: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <article className="border-app-border bg-surface flex min-h-[250px] shrink-0 flex-col overflow-hidden rounded-xl border">
        <h2 className="text-app border-app-border shrink-0 border-b p-3 text-sm font-semibold">
          {t('occupancyReport.table.title')}
        </h2>
        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[980px] table-fixed whitespace-nowrap">
            <colgroup>
              <col className="w-[70px]" />
              <col className="w-[150px]" />
              <col className="w-[130px]" />
              <col className="w-[130px]" />
              <col className="w-[140px]" />
              <col className="w-[130px]" />
              <col className="w-[140px]" />
              <col className="w-[170px]" />
              <col className="w-[150px]" />
            </colgroup>
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2.5 font-semibold">{t('common.sequenceNumber')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('occupancyReport.table.building')}</th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('occupancyReport.table.totalRooms')}
                </th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('occupancyReport.table.totalBeds')}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t('occupancyReport.table.occupied')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('occupancyReport.table.vacant')}</th>
                <th className="px-3 py-2.5 font-semibold">
                  {t('occupancyReport.table.occupancy')}
                </th>
                <th className="px-3 py-2.5 font-semibold">{t('occupancyReport.table.compared')}</th>
                <th className="px-3 py-2.5 font-semibold">{t('occupancyReport.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedBuildings.map((item, index) => {
                const change = Number((item.occupancyRate - item.previousRate).toFixed(1))
                const healthy = item.occupancyRate >= 75
                return (
                  <tr key={item.building} className="hover:bg-secondary/10">
                    <td data-column="index" className="text-app-muted px-3 py-2.5">
                      {(page - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="text-app px-3 py-2.5 font-semibold">
                      {displayBuilding(item.building)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {numberFormatter.format(item.totalRooms)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {numberFormatter.format(item.totalBeds)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {numberFormatter.format(item.occupiedBeds)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {numberFormatter.format(item.vacantBeds)}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold">{item.occupancyRate}%</td>
                    <td
                      className={`px-3 py-2.5 text-center ${change >= 0 ? 'text-success' : 'text-danger'}`}
                    >
                      {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
                    </td>
                    <td data-column="status" className="px-3 py-2.5">
                      <span className={`${healthy ? 'soft-success' : 'soft-warning'} status-badge`}>
                        {t(
                          healthy
                            ? 'occupancyReport.status.normal'
                            : 'occupancyReport.status.attention',
                        )}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={page}
            totalItems={buildingSummary.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      </article>
    </section>
  )
}
