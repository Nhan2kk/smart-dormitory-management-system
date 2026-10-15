import { useAuthStore as useBillingAuth } from '../../../app/store/auth.store'
import { hasPermission as hasBillingPermission } from '../../../common/utils/permission'
import { RoomUtilityManagementPanel } from '../../room-utilities/components/RoomUtilityManagementPanel'
/*eslint-disable */
import { CalendarDays, ChevronDown, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown } from '../../../common/components'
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
  const [roomBilling, setRoomBilling] = useState(false)
  const billingUser = useBillingAuth().user
  const canManageBilling =
    hasBillingPermission(billingUser, 'hoa_don.quan_ly') ||
    hasBillingPermission(billingUser, 'iot.quan_ly')
  const { notify } = useAppStore()
  const [building, setBuilding] = useState('all')
  const [month, setMonth] = useState(String(currentMonth))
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
          month: Number(month),
          year: currentYear,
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
    [building, month, notify, t],
  )

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Sau mỗi giờ IoT gửi số đo mới: chỉ tháng hiện tại mới đổi số liệu.
  useIotTelemetryRefresh(() => {
    if (Number(month) === new Date().getMonth() + 1) void loadData(true)
  })

  const tableFilter = useMemo(
    () => ({
      building: building === 'all' ? undefined : building,
      month: Number(month),
      year: currentYear,
    }),
    [building, month],
  )

  const filteredRooms = rooms.filter((room) => building === 'all' || room.building === building)

  const trends = analytics?.trends
    ? analytics.trends.filter((trend) => trend.month <= Number(month))
    : []

  const occupiedRoomsCount =
    summary?.occupiedRooms ?? filteredRooms.filter((r) => r.occupants > 0).length

  const totalRoomsCount = summary?.totalRooms ?? filteredRooms.length

  if (roomBilling) return <RoomUtilityManagementPanel onBack={() => setRoomBilling(false)} />

  return (
    <section className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 h-14 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app flex items-center gap-2 text-[22px] font-semibold">
          {t('utilityManagement.title')}
        </h1>
        {canManageBilling && (
          <button
            onClick={() => setRoomBilling(true)}
            className="border-app-border text-primary rounded-lg border px-3 py-2"
          >
            {t('roomUtility.title')}
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-44">
            <Dropdown
              value={building}
              onChange={setBuilding}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allBuildings') },
                ...BUILDINGS.map((value) => ({
                  value,
                  label: t('utilityManagement.building', { name: value }),
                })),
              ]}
            />
          </div>
          <label className="border-app-border bg-surface relative flex min-w-44 items-center gap-2 rounded-lg border px-3 py-2">
            <CalendarDays className="text-primary" size={17} />
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              aria-label={t('utilityManagement.filters.month')}
              className="text-app min-w-0 flex-1 appearance-none border-0 bg-transparent pr-5 font-medium outline-none"
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {t('utilityManagement.month', { month: value, year: currentYear })}
                </option>
              ))}
            </select>
            <ChevronDown
              className="text-app-muted pointer-events-none absolute right-3"
              size={14}
            />
          </label>

          <Button
            variant="secondary"
            onClick={() => void loadData()}
            disabled={loading}
            className="px-2"
            title={t('utilityManagement.refresh')}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>
      </header>

      {!loading && rooms.length === 0 ? (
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
