/*eslint-disable */
import { Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useDebounce } from '../../../common/hooks/useDebounce'
import {
  Dropdown,
  MonthPicker,
  RefreshButton,
  Skeleton,
  SkeletonPanel,
  SkeletonStatCards,
  SkeletonTablePanel,
} from '../../../common/components'
import type {
  UtilityManagementAnalyticsData,
  UtilityManagementRoom,
  UtilityManagementSummaryData,
} from '../../../common/types/utility-management.type'
import { utilityApi } from '../api/utility.api'
import {
  UtilityManagementAnalytics,
  UtilityManagementSummary,
  UtilityRoomTable,
} from '../components'

const BUILDINGS = ['A', 'B', 'C'] as const
const currentPeriod = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: 'numeric',
}).formatToParts(new Date())
const currentYear = Number(currentPeriod.find((part) => part.type === 'year')?.value)
const currentMonth = Number(currentPeriod.find((part) => part.type === 'month')?.value)

export function UtilityManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [building, setBuilding] = useState('all')
  const [period, setPeriod] = useState({ year: currentYear, month: currentMonth })
  const month = period.month
  const year = period.year
  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounce(keyword.trim(), 300)
  const [status, setStatus] = useState('all')
  const [loading, setLoading] = useState(false)
  const [tableReloadKey, setTableReloadKey] = useState(0)

  const [rooms, setRooms] = useState<UtilityManagementRoom[]>([])
  const [summary, setSummary] = useState<UtilityManagementSummaryData | null>(null)
  const [analytics, setAnalytics] = useState<UtilityManagementAnalyticsData | null>(null)

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  /** `silent`: tải lại ngầm khi WebSocket báo số đo mới, không xóa bảng đang xem. */
  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true)
        setRooms([])
        setSummary(null)
        setAnalytics(null)
      }
      try {
        const payload = {
          building: building === 'all' ? undefined : building,
          month,
          year,
        }

        const [roomsRes, summaryRes, analyticsRes] = await Promise.all([
          utilityApi.getRooms(payload),
          utilityApi.getSummary(payload),
          utilityApi.getAnalytics(payload),
        ])

        setRooms(roomsRes || [])
        setTableReloadKey((key) => key + 1)
        setSummary(summaryRes || null)
        setAnalytics(analyticsRes || null)
      } catch {
        if (!silent) notify(t('common.unknownError'), 'error')
      } finally {
        setLoading(false)
      }
    },
    [building, month, year, notify, t],
  )

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Sau mỗi giờ IoT gửi số đo mới: chỉ tháng hiện tại mới đổi số liệu.
  useIotTelemetryRefresh(() => {
    if (month === currentMonth && year === currentYear) void loadData(true)
  })

  const tableFilter = useMemo(
    () => ({
      building: building === 'all' ? undefined : building,
      month,
      year,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
    }),
    [building, month, year, debouncedKeyword, status],
  )

  const filteredRooms = rooms.filter((room) => building === 'all' || room.building === building)

  const trends = analytics?.trends ? analytics.trends.filter((trend) => trend.month <= month) : []

  const occupiedRoomsCount =
    summary?.occupiedRooms ?? filteredRooms.filter((r) => r.occupants > 0).length

  const totalRoomsCount = summary?.totalRooms ?? filteredRooms.length
  // Trước lần tải đầu (`loading` còn false tới khi effect chạy) cũng hiện khung chờ, không nháy "trống".
  const ready = useFirstLoad(loading)

  return (
    <section className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 h-14 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityManagement.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="utility-management.rooms" disabled={loading} />
          <RefreshButton onClick={() => void loadData()} loading={loading} />
        </div>
      </header>

      {/* Tìm kiếm và lọc dưới tiêu đề: tòa và tháng áp cho cả trang, từ khóa và trạng thái cho bảng phòng. */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <label className="focus-group border-app-border bg-surface flex w-full min-w-0 items-center h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 sm:w-[300px]">
          <Search className="text-app-muted shrink-0" size={16} aria-hidden="true" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder={t('utilityManagement.filters.search')}
            aria-label={t('utilityManagement.filters.search')}
            className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
          />
        </label>
        <Dropdown
          value={building}
          onChange={setBuilding}
          className="w-full sm:w-48"
          options={[
            { value: 'all', label: t('utilityManagement.filters.allBuildings') },
            ...BUILDINGS.map((value) => ({
              value,
              label: t('utilityManagement.building', { name: value }),
            })),
          ]}
        />
        <MonthPicker
          value={period}
          onChange={setPeriod}
          max={{ year: currentYear, month: currentMonth }}
          ariaLabel={t('utilityManagement.filters.month')}
          className="w-full sm:w-48"
        />
        <Dropdown
          value={status}
          onChange={setStatus}
          className="w-full sm:w-48"
          options={[
            { value: 'all', label: t('utilityManagement.filters.allStatuses') },
            { value: 'normal', label: t('utilityManagement.status.normal') },
            { value: 'anomaly', label: t('utilityManagement.status.anomaly') },
          ]}
        />
      </div>

      {loading || !ready ? (
        // Đang tải (lần đầu hoặc đổi tòa/tháng): dữ liệu cũ đã xóa nên hiện khung chờ theo bố cục thật.
        <div aria-busy="true" className="contents">
          <span role="status" className="sr-only">
            {t('common.loading')}
          </span>
          <SkeletonStatCards count={4} />
          <div
            aria-hidden="true"
            className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[0.8] xl:grid-cols-12"
          >
            <div className="border-app-border bg-surface flex min-h-56 flex-col gap-3 rounded-xl border p-3 xl:col-span-5 xl:min-h-0">
              <Skeleton className="h-4 w-40" />
              <div className="flex min-h-0 flex-1 items-end gap-2">
                {[55, 70, 45, 80, 65, 90, 60, 75].map((height, i) => (
                  <Skeleton
                    key={i}
                    className="flex-1 rounded-t-md"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="border-app-border bg-surface flex min-h-56 flex-col gap-3 rounded-xl border p-3 xl:col-span-3 xl:min-h-0">
              <Skeleton className="h-4 w-32" />
              <div className="flex flex-1 items-center justify-center">
                <Skeleton className="aspect-square w-32 rounded-full" />
              </div>
            </div>
            <SkeletonPanel lines={5} className="min-h-56 xl:col-span-4 xl:min-h-0" />
          </div>
          <SkeletonTablePanel toolbar columns={8} rows={5} className="min-h-80 flex-1 xl:min-h-0" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="border-app-border bg-surface text-app-muted rounded-xl border p-8 text-center">
          {t('common.noData')}
        </div>
      ) : (
        <>
          <UtilityManagementSummary
            rooms={filteredRooms}
            occupiedRooms={occupiedRoomsCount}
            totalRooms={totalRoomsCount}
            locale={locale}
          />

          <UtilityManagementAnalytics rooms={filteredRooms} trends={trends} locale={locale} />

          <UtilityRoomTable filter={tableFilter} reloadKey={tableReloadKey} locale={locale} />
        </>
      )}
    </section>
  )
}
