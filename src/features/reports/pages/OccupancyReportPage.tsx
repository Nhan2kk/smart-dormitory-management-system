import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { BedDouble, Building2, DoorOpen, Gauge, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
import { OccupancyReportTable } from '../components/OccupancyReportTable'
import type {
  OccupancyBuildingSummary,
  OccupancyReportData,
  OccupancySnapshot,
} from '../../../common/types'
import { reportApi } from '../api/report.api'
import { useAcademicYearReport } from '../hooks/useAcademicYearReport'
import { SEMESTERS, currentSemester, roomTypeLabel, semesterMonths, uniqueValues } from '../utils'

const EMPTY_REPORT: OccupancyReportData = {
  academicYear: '',
  previousAcademicYear: '',
  academicYears: [],
  rows: [],
  previousRows: [],
}
const BUILDING_FILLS = ['fill-primary', 'fill-secondary', 'fill-warning', 'fill-accent']
const BUILDING_MARKERS = ['bg-primary', 'bg-secondary', 'bg-warning', 'bg-accent']

const sum = (rows: OccupancySnapshot[], key: 'totalRooms' | 'totalBeds' | 'occupiedBeds') =>
  rows.reduce((total, row) => total + row[key], 0)

const getRate = (occupied: number, total: number) =>
  total === 0 ? 0 : Number(((occupied / total) * 100).toFixed(1))
/** Tỷ lệ của một nhóm bản ghi; null khi không có dữ liệu (tháng chưa tới, năm trước trống). */
const rateOf = (rows: OccupancySnapshot[]) =>
  rows.length === 0 ? null : getRate(sum(rows, 'occupiedBeds'), sum(rows, 'totalBeds'))

type ReportFilters = { building: string; roomType: string }

export function OccupancyReportPage() {
  const { t, i18n } = useTranslation()
  const [academicYear, setAcademicYear] = useState('')
  const [semester, setSemester] = useState<string>(currentSemester())
  const [building, setBuilding] = useState('all')
  const [roomType, setRoomType] = useState('all')
  const [month, setMonth] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale])

  const displayBuilding = (value: string) =>
    value ? t('occupancyReport.buildingLabel', { name: value.replace(/^Tòa\s+/i, '') }) : '—'
  const { data, loading, reload } = useAcademicYearReport(
    reportApi.occupancy,
    academicYear,
    EMPTY_REPORT,
    'occupancyReport.messages.loadFailed',
  )
  const selectedYear = academicYear || data.academicYear
  const previousYear = data.previousAcademicYear
  const buildings = useMemo(() => uniqueValues(data.rows.map((row) => row.building)), [data.rows])
  const roomTypes = useMemo(() => uniqueValues(data.rows.map((row) => row.roomType)), [data.rows])
  const months = semesterMonths(semester)
  const inScope = (row: OccupancySnapshot) =>
    row.semester === semester &&
    (building === 'all' || row.building === building) &&
    (roomType === 'all' || row.roomType === roomType)

  const trendScope = data.rows.filter(inScope)
  const previousScope = data.previousRows.filter(inScope)
  // Mặc định là tháng gần nhất có dữ liệu trong học kỳ.
  const latestMonth = months.filter((value) => trendScope.some((row) => row.month === value)).at(-1)
  const selectedMonth =
    month && months.includes(Number(month)) ? Number(month) : (latestMonth ?? months[0])

  const currentRows = trendScope.filter((row) => row.month === selectedMonth)
  const previousRows = previousScope.filter((row) => row.month === selectedMonth)

  const totalRooms = sum(currentRows, 'totalRooms')
  const totalBeds = sum(currentRows, 'totalBeds')
  const occupiedBeds = sum(currentRows, 'occupiedBeds')
  const vacantBeds = totalBeds - occupiedBeds
  const occupancyRate = getRate(occupiedBeds, totalBeds)
  const previousRate = rateOf(previousRows)
  const rateChange =
    previousRate === null ? null : Number((occupancyRate - previousRate).toFixed(1))

  const trendData = months.map((currentMonth) => {
    const rows = trendScope.filter((row) => row.month === currentMonth)
    const previous = previousScope.filter((row) => row.month === currentMonth)
    return {
      month: t('occupancyReport.shortMonth', { month: currentMonth }),
      current: rateOf(rows),
      previous: rateOf(previous),
    }
  })

  const previousByBuilding = (buildingName: string) => {
    return rateOf(previousRows.filter((row) => row.building === buildingName))
  }

  const buildingSummary: OccupancyBuildingSummary[] = buildings
    .filter((item) => building === 'all' || item === building)
    .map((item) => {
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

  const safePage = Math.min(page, Math.max(1, Math.ceil(buildingSummary.length / pageSize)))

  const advancedFilters: ReportFilters = { building, roomType }
  const defaultAdvancedFilters: ReportFilters = { building: 'all', roomType: 'all' }
  const advancedFilterOptions: Record<
    keyof ReportFilters,
    Array<{ value: string; label: string }>
  > = {
    building: [
      { value: 'all', label: t('occupancyReport.filters.allBuildings') },
      ...buildings.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    roomType: [
      { value: 'all', label: t('occupancyReport.filters.allRoomTypes') },
      ...roomTypes.map((value) => ({ value, label: roomTypeLabel(t, value) })),
    ],
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('occupancyReport.title')}</h1>
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.REPORT_OCCUPANCY_EXPORT}>
            <ExportButton tableId="reports.occupancy" variant="secondary" />
          </PermissionGate>
          <RefreshButton onClick={() => void reload()} loading={loading} />
        </div>
      </header>

      <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
        <SearchToolbar<ReportFilters>
          inline
          leading={
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown
                value={selectedYear}
                onChange={(value) => {
                  setAcademicYear(value)
                  setBuilding('all')
                  setRoomType('all')
                  setMonth('')
                  setPage(1)
                }}
                options={data.academicYears.map((value) => ({
                  value,
                  label: `${t('occupancyReport.filters.academicYear')}: ${value}`,
                }))}
              />
              <Dropdown
                value={semester}
                onChange={(value) => {
                  setSemester(value)
                  setMonth('')
                  setPage(1)
                }}
                options={SEMESTERS.map((value) => ({
                  value,
                  label: t(`occupancyReport.semesters.${value}`),
                }))}
              />
              <Dropdown
                value={String(selectedMonth)}
                onChange={(value) => {
                  setMonth(value)
                  setPage(1)
                }}
                options={months.map((value) => ({
                  value: String(value),
                  label: t('occupancyReport.month', { month: value }),
                }))}
              />
            </div>
          }
          filters={advancedFilters}
          defaultFilters={defaultAdvancedFilters}
          onApply={(next) => {
            setBuilding(next.building as typeof building)
            setRoomType(next.roomType as typeof roomType)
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
                label={t('searchToolbar.fields.roomType')}
                value={draft.roomType}
                onChange={(value) => setField('roomType', value)}
                options={advancedFilterOptions.roomType}
              />
            </>
          )}
        />
      </section>

      <StatCardGrid count={5}>
        <StatCard
          size="sm"
          icon={Gauge}
          label={t('occupancyReport.metrics.currentOccupancy')}
          value={`${occupancyRate}%`}
          note={{
            text:
              rateChange === null
                ? t('occupancyReport.metrics.noPreviousData')
                : t('occupancyReport.metrics.comparedWithPrevious', {
                    value: `${rateChange >= 0 ? '+' : ''}${rateChange}%`,
                  }),
          }}
          tone="green"
        />
        <StatCard
          size="sm"
          icon={BedDouble}
          label={t('occupancyReport.metrics.totalBeds')}
          value={numberFormatter.format(totalBeds)}
          note={{ text: t('occupancyReport.metrics.inSelectedScope') }}
          tone="blue"
        />
        <StatCard
          size="sm"
          icon={Users}
          label={t('occupancyReport.metrics.occupied')}
          value={numberFormatter.format(occupiedBeds)}
          note={{ text: `${occupancyRate}%` }}
          tone="green"
        />
        <StatCard
          size="sm"
          icon={DoorOpen}
          label={t('occupancyReport.metrics.vacant')}
          value={numberFormatter.format(vacantBeds)}
          note={{ text: `${Number((100 - occupancyRate).toFixed(1))}%` }}
          tone="orange"
        />
        <StatCard
          size="sm"
          icon={Building2}
          label={t('occupancyReport.metrics.totalRooms')}
          value={numberFormatter.format(totalRooms)}
          note={{ text: t('occupancyReport.metrics.roomsInScope') }}
          tone="violet"
        />
      </StatCardGrid>

      <div className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[1.05_1_0%] xl:shrink xl:grid-cols-12">
        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-8 xl:h-full">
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
                <Tooltip
                  cursor={false}
                  content={({ active, label, payload }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <div className="border-app-border bg-surface min-w-48 rounded-lg border p-3 shadow-lg">
                        <p className="text-app mb-2 font-semibold">{label}</p>
                        <div className="space-y-1.5">
                          {[
                            { key: 'previous', label: previousYear, marker: 'bg-accent' },
                            { key: 'current', label: selectedYear, marker: 'bg-primary' },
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
                                  {item?.value === null || item?.value === undefined
                                    ? '—'
                                    : `${Number(item.value).toFixed(1)}%`}
                                </strong>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name={previousYear}
                  className="!stroke-accent"
                  strokeWidth={2}
                  dot={{ r: 2.5, className: 'fill-surface stroke-accent', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="current"
                  name={selectedYear}
                  className="!stroke-primary"
                  strokeWidth={2.5}
                  dot={{ r: 3, className: 'fill-surface stroke-primary', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 items-center justify-center gap-5 pt-1">
            <span className="text-app flex items-center gap-1.5">
              <span className="bg-accent h-0.5 w-4 rounded-full" />
              {previousYear}
            </span>
            <span className="text-app flex items-center gap-1.5">
              <span className="bg-primary h-0.5 w-4 rounded-full" />
              {selectedYear}
            </span>
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:col-span-4 xl:h-full">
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
                        className={BUILDING_FILLS[index % BUILDING_FILLS.length]}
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
                  <span className="text-app flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${BUILDING_MARKERS[index % BUILDING_MARKERS.length]}`}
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

      <article className="border-app-border bg-surface flex min-h-[250px] shrink-0 flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:flex-[0.95_1_0%] xl:shrink">
        <h2 className="text-app border-app-border shrink-0 border-b p-3 text-sm font-semibold">
          {t('occupancyReport.table.title')}
        </h2>
        <OccupancyReportTable
          rows={buildingSummary}
          loading={loading}
          formatNumber={(value) => numberFormatter.format(value)}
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
