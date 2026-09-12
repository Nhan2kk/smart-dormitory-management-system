import { BedDouble, BedSingle, Download, RotateCcw, Search, UsersRound, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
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
import { Button, Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type { RoomReportStatus } from '../../../common/types'
import {
  MOCK_ROOM_REPORT,
  ROOM_REPORT_ACADEMIC_YEARS,
  ROOM_REPORT_BUILDINGS,
  ROOM_REPORT_FLOORS,
  ROOM_REPORT_TYPES,
} from '../../../mocks/room-report.mock'

const ROOM_STATUSES: RoomReportStatus[] = ['occupied', 'vacant', 'maintenance']
const STATUS_STYLE: Record<RoomReportStatus, string> = {
  occupied: 'soft-success',
  vacant: 'soft-warning',
  maintenance: 'soft-danger',
}
const CHART_STYLE = {
  occupied: { fill: 'fill-primary', marker: 'bg-primary' },
  vacant: { fill: 'fill-warning', marker: 'bg-warning' },
  maintenance: { fill: 'fill-chart-danger', marker: 'bg-chart-danger' },
} as const

function RoomMetricCard({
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
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="text-app block text-[22px] leading-none font-semibold">{value}</strong>
        <h2 className="text-app-muted mt-1 text-sm font-semibold">{label}</h2>
        <p className="text-app-muted mt-1 truncate">{note}</p>
      </div>
    </article>
  )
}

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
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize)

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

  const resetFilters = () => {
    setAcademicYear('2025 - 2026')
    setSemester('semester_2')
    setBuilding('all')
    setFloor('all')
    setRoomType('all')
    setStatus('all')
    setKeyword('')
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

      <div className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-[repeat(6,minmax(135px,1fr))_auto]">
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
        <Dropdown
          value={building}
          onChange={(value) => updateFilter(setBuilding, value)}
          options={[
            { value: 'all', label: t('roomReport.filters.allBuildings') },
            ...ROOM_REPORT_BUILDINGS.map((value) => ({ value, label: displayBuilding(value) })),
          ]}
        />
        <Dropdown
          value={floor}
          onChange={(value) => updateFilter(setFloor, value)}
          options={[
            { value: 'all', label: t('roomReport.filters.allFloors') },
            ...ROOM_REPORT_FLOORS.map((value) => ({
              value: String(value),
              label: t('roomReport.floorLabel', { floor: value }),
            })),
          ]}
        />
        <Dropdown
          value={roomType}
          onChange={(value) => updateFilter(setRoomType, value)}
          options={[
            { value: 'all', label: t('roomReport.filters.allRoomTypes') },
            ...ROOM_REPORT_TYPES.map((value) => ({
              value,
              label: t(`occupancyReport.roomTypes.${value}`),
            })),
          ]}
        />
        <Dropdown
          value={status}
          onChange={(value) => updateFilter(setStatus, value)}
          options={[
            { value: 'all', label: t('roomReport.filters.allStatuses') },
            ...ROOM_STATUSES.map((value) => ({ value, label: t(`roomReport.status.${value}`) })),
          ]}
        />
        <Button variant="secondary" onClick={resetFilters}>
          <span className="flex items-center justify-center gap-2 whitespace-nowrap">
            <RotateCcw size={15} /> {t('roomReport.filters.reset')}
          </span>
        </Button>
      </div>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RoomMetricCard
          icon={BedDouble}
          label={t('roomReport.metrics.total')}
          value={numberFormatter.format(baseRows.length)}
          note={numberFormatter.format(totalCapacity)}
          tone="soft-primary"
        />
        <RoomMetricCard
          icon={UsersRound}
          label={t('roomReport.metrics.occupied')}
          value={numberFormatter.format(statusCounts.occupied)}
          note={`${occupancyRate.toFixed(1)}%`}
          tone="soft-success"
        />
        <RoomMetricCard
          icon={BedSingle}
          label={t('roomReport.metrics.vacant')}
          value={numberFormatter.format(statusCounts.vacant)}
          note={numberFormatter.format(availableBeds)}
          tone="soft-warning"
        />
        <RoomMetricCard
          icon={Wrench}
          label={t('roomReport.metrics.maintenance')}
          value={numberFormatter.format(statusCounts.maintenance)}
          note={t('roomReport.status.maintenance')}
          tone="soft-danger"
        />
      </div>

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
          <label className="focus-group border-app-border bg-surface flex min-w-[220px] items-center rounded-lg border px-3">
            <Search size={15} className="text-app-muted shrink-0" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('roomReport.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1120px] table-fixed whitespace-nowrap">
            <colgroup>
              <col className="w-[60px]" />
              <col className="w-[120px]" />
              <col className="w-[85px]" />
              <col className="w-[105px]" />
              <col className="w-[150px]" />
              <col className="w-[100px]" />
              <col className="w-[95px]" />
              <col className="w-[105px]" />
              <col className="w-[190px]" />
              <col className="w-[135px]" />
            </colgroup>
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2 font-semibold">{t('common.sequenceNumber')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.building')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.floor')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.room')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.roomType')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.capacity')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.occupied')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.vacant')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.occupancy')}</th>
                <th className="px-3 py-2 font-semibold">{t('roomReport.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-app-muted py-10 text-center">
                    {t('roomReport.table.empty')}
                  </td>
                </tr>
              ) : (
                pageRows.map((row, index) => {
                  const rate = row.capacity === 0 ? 0 : (row.occupants / row.capacity) * 100
                  return (
                    <tr key={row.id} className="hover:bg-secondary/10">
                      <td data-column="index" className="text-app-muted px-3 py-2">
                        {(safePage - 1) * pageSize + index + 1}
                      </td>
                      <td className="px-3 py-2 text-center">{displayBuilding(row.building)}</td>
                      <td className="px-3 py-2 text-center">{row.floor}</td>
                      <td className="text-app px-3 py-2 text-center font-semibold">{row.room}</td>
                      <td className="px-3 py-2">
                        {t(`occupancyReport.roomTypes.${row.roomType}`)}
                      </td>
                      <td className="px-3 py-2 text-center">{row.capacity}</td>
                      <td className="px-3 py-2 text-center">{row.occupants}</td>
                      <td className="px-3 py-2 text-center">{row.capacity - row.occupants}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="bg-surface-muted h-2 flex-1 overflow-hidden rounded-full">
                            <div
                              className="bg-success h-full rounded-full"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="w-12 text-right">{rate.toFixed(0)}%</span>
                        </div>
                      </td>
                      <td data-column="status" className="px-3 py-2">
                        <span className={`${STATUS_STYLE[row.status]} status-badge`}>
                          {t(`roomReport.status.${row.status}`)}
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
            totalItems={filteredRows.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
          />
        </div>
      </article>
    </section>
  )
}
