import { BedDouble, BedSingle, Download, UsersRound, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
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
import { RoomReportTable } from '../components/RoomReportTable'
import type { RoomReportStatus } from '../../../common/types'
import {
  MOCK_ROOM_REPORT,
  ROOM_REPORT_ACADEMIC_YEARS,
  ROOM_REPORT_BUILDINGS,
  ROOM_REPORT_FLOORS,
  ROOM_REPORT_TYPES,
} from '../../../mocks/room-report.mock'

const ROOM_STATUSES: RoomReportStatus[] = ['occupied', 'vacant', 'maintenance']
const CHART_STYLE = {
  occupied: { fill: 'fill-primary', marker: 'bg-primary' },
  vacant: { fill: 'fill-warning', marker: 'bg-warning' },
  maintenance: { fill: 'fill-chart-danger', marker: 'bg-chart-danger' },
} as const

type ReportFilters = { building: string; floor: string; roomType: string; status: string }

export function RoomReportPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [academicYear, setAcademicYear] = useState('2025 - 2026')
  const [semester, setSemester] = useState('semester_2')
  const [building, setBuilding] = useState('all')
  const [floor, setFloor] = useState('all')
  const [roomType, setRoomType] = useState('all')
  const [status, setStatus] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const displayBuilding = (value: string) =>
    t('roomReport.buildingLabel', { name: value.replace('Tòa ', '') })

  const baseRows = useMemo(
    () =>
      MOCK_ROOM_REPORT.filter(
        (row) =>
          row.academicYear === academicYear &&
          row.semester === semester &&
          (building === 'all' || row.building === building) &&
          (floor === 'all' || row.floor === Number(floor)) &&
          (roomType === 'all' || row.roomType === roomType),
      ),
    [academicYear, building, floor, roomType, semester],
  )
  const statusCounts = Object.fromEntries(
    ROOM_STATUSES.map((value) => [value, baseRows.filter((row) => row.status === value).length]),
  ) as Record<RoomReportStatus, number>
  const scopeRows = baseRows.filter((row) => status === 'all' || row.status === status)
  const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
  const filteredRows = scopeRows.filter(
    (row) => !normalizedKeyword || row.room.toLocaleLowerCase(locale).includes(normalizedKeyword),
  )
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredRows.length / pageSize)))

  const totalCapacity = baseRows.reduce((sum, row) => sum + row.capacity, 0)
  const totalOccupants = baseRows.reduce((sum, row) => sum + row.occupants, 0)
  const occupancyRate = totalCapacity === 0 ? 0 : (totalOccupants / totalCapacity) * 100
  const availableBeds = Math.max(0, totalCapacity - totalOccupants)

  const buildingData = ROOM_REPORT_BUILDINGS.filter(
    (value) => building === 'all' || value === building,
  ).map((value) => {
    const rows = scopeRows.filter((row) => row.building === value)
    return {
      building: displayBuilding(value),
      occupied: rows.filter((row) => row.status === 'occupied').length,
      vacant: rows.filter((row) => row.status === 'vacant').length,
      maintenance: rows.filter((row) => row.status === 'maintenance').length,
    }
  })

  const trendData = [-4.1, -2.6, -1.2, 0.7, -0.4, 1.1].map((change, index) => ({
    month: t('occupancyReport.shortMonth', { month: index + 1 }),
    rate: Number(Math.min(100, Math.max(0, occupancyRate + change)).toFixed(1)),
  }))

  const updateFilter = (setter: (value: string) => void, value: string) => {
    setter(value)
    setPage(1)
  }

  const exportReport = () => {
    const csv = [
      [
        t('roomReport.table.building'),
        t('roomReport.table.floor'),
        t('roomReport.table.room'),
        t('roomReport.table.roomType'),
        t('roomReport.table.capacity'),
        t('roomReport.table.occupied'),
        t('roomReport.table.status'),
      ].join(','),
      ...filteredRows.map((row) =>
        [
          displayBuilding(row.building),
          row.floor,
          row.room,
          t(`occupancyReport.roomTypes.${row.roomType}`),
          row.capacity,
          row.occupants,
          t(`roomReport.status.${row.status}`),
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `room-report-${academicYear.replaceAll(' ', '')}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('roomReport.messages.exported'), 'success')
  }

  const advancedFilters: ReportFilters = { building, floor, roomType, status }
  const defaultAdvancedFilters: ReportFilters = {
    building: 'all',
    floor: 'all',
    roomType: 'all',
    status: 'all',
  }
  const advancedFilterOptions: Record<
    keyof ReportFilters,
    Array<{ value: string; label: string }>
  > = {
    building: [
      { value: 'all', label: t('roomReport.filters.allBuildings') },
      ...ROOM_REPORT_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
    ],
    floor: [
      { value: 'all', label: t('roomReport.filters.allFloors') },
      ...ROOM_REPORT_FLOORS.map((value) => ({
        value: String(value),
        label: t('roomReport.floorLabel', { floor: value }),
      })),
    ],
    roomType: [
      { value: 'all', label: t('roomReport.filters.allRoomTypes') },
      ...ROOM_REPORT_TYPES.map((value) => ({
        value,
        label: t(`occupancyReport.roomTypes.${value}`),
      })),
    ],
    status: [
      { value: 'all', label: t('roomReport.filters.allStatuses') },
      ...ROOM_STATUSES.map((value) => ({ value, label: t(`roomReport.status.${value}`) })),
    ],
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('roomReport.title')}</h1>
        <PermissionGate permission={PERMISSIONS.REPORT_EXPORT}>
          <Button variant="secondary" onClick={exportReport}>
            <span className="flex items-center gap-2">
              <Download size={16} /> {t('roomReport.export')}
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
          placeholder={t('roomReport.filters.search')}
          leading={
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown
                value={academicYear}
                onChange={(value) => updateFilter(setAcademicYear, value)}
                options={ROOM_REPORT_ACADEMIC_YEARS.map((value) => ({ value, label: value }))}
              />
              <Dropdown
                value={semester}
                onChange={(value) => updateFilter(setSemester, value)}
                options={['semester_1', 'semester_2'].map((value) => ({
                  value,
                  label: t(`occupancyReport.semesters.${value}`),
                }))}
              />
            </div>
          }
          filters={advancedFilters}
          defaultFilters={defaultAdvancedFilters}
          onApply={(next) => {
            setBuilding(next.building as typeof building)
            setFloor(next.floor as typeof floor)
            setRoomType(next.roomType as typeof roomType)
            setStatus(next.status as typeof status)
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
                label={t('searchToolbar.fields.roomType')}
                value={draft.roomType}
                onChange={(value) => setField('roomType', value)}
                options={advancedFilterOptions.roomType}
              />
              <SearchSelect
                label={t('searchToolbar.fields.status')}
                value={draft.status}
                onChange={(value) => setField('status', value)}
                options={advancedFilterOptions.status}
              />
            </>
          )}
        />
      </section>

      <StatCardGrid count={4}>
        <StatCard
          icon={BedDouble}
          label={t('roomReport.metrics.total')}
          value={numberFormatter.format(baseRows.length)}
          note={{ text: numberFormatter.format(totalCapacity) }}
          tone="blue"
        />
        <StatCard
          icon={UsersRound}
          label={t('roomReport.metrics.occupied')}
          value={numberFormatter.format(statusCounts.occupied)}
          note={{ text: `${occupancyRate.toFixed(1)}%` }}
          tone="green"
        />
        <StatCard
          icon={BedSingle}
          label={t('roomReport.metrics.vacant')}
          value={numberFormatter.format(statusCounts.vacant)}
          note={{ text: numberFormatter.format(availableBeds) }}
          tone="orange"
        />
        <StatCard
          icon={Wrench}
          label={t('roomReport.metrics.maintenance')}
          value={numberFormatter.format(statusCounts.maintenance)}
          note={{ text: t('roomReport.status.maintenance') }}
          tone="red"
        />
      </StatCardGrid>

      <div className="grid shrink-0 gap-3 xl:min-h-[190px] xl:flex-[0.9_1_0%] xl:shrink xl:grid-cols-2">
        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:h-full">
          <h2 className="text-app text-sm font-semibold">{t('roomReport.charts.byBuilding')}</h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buildingData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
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
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <Tooltip cursor={false} />
                {ROOM_STATUSES.map((value) => (
                  <Bar
                    key={value}
                    dataKey={value}
                    stackId="rooms"
                    name={t(`roomReport.status.${value}`)}
                    className={CHART_STYLE[value].fill}
                    barSize={48}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex shrink-0 justify-center gap-4 pt-1">
            {ROOM_STATUSES.map((value) => (
              <span key={value} className="text-app flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${CHART_STYLE[value].marker}`} />
                {t(`roomReport.status.${value}`)}
              </span>
            ))}
          </div>
        </article>

        <article className="border-app-border bg-surface flex h-[270px] flex-col rounded-xl border p-3 xl:h-full">
          <h2 className="text-app text-sm font-semibold">
            {t('roomReport.charts.occupancyTrend')}
          </h2>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 12, right: 18, left: -8, bottom: 0 }}>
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
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip
                  cursor={false}
                  formatter={(value) => [`${value}%`, t('roomReport.table.occupancy')]}
                />
                <Line
                  type="monotone"
                  dataKey="rate"
                  className="!stroke-primary"
                  strokeWidth={2.5}
                  dot={{ r: 3, className: 'fill-surface stroke-primary', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <article className="border-app-border bg-surface flex min-h-[320px] shrink-0 flex-[1.1_1_0%] flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:shrink">
        <div className="border-app-border flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          <h2 className="text-app mr-auto text-sm font-semibold">{t('roomReport.table.title')}</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', ...ROOM_STATUSES] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => updateFilter(setStatus, value)}
                className={`${status === value ? 'soft-primary' : 'text-app-muted interactive-muted'} rounded-lg px-3 py-2 font-normal`}
              >
                {value === 'all'
                  ? t('roomReport.filters.allStatuses')
                  : t(`roomReport.status.${value}`)}{' '}
                ({value === 'all' ? baseRows.length : statusCounts[value]})
              </button>
            ))}
          </div>
        </div>
        <RoomReportTable
          rows={filteredRows}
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
