import {
  CalendarDays,
  ChevronDown,
  FileCheck,
  Gauge,
  RefreshCw,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown } from '../../../common/components'
import type {
  UtilityManagementAnalyticsData,
  UtilityManagementRoom,
  UtilityManagementSummaryData,
} from '../../../common/types/utility-management.type'
import {
  MOCK_UTILITY_MANAGEMENT_ROOMS,
  MOCK_UTILITY_MANAGEMENT_TRENDS,
  MOCK_UTILITY_OCCUPANCY,
  UTILITY_MANAGEMENT_BUILDINGS,
} from '../../../mocks/utility-management.mock'
import { utilityApi } from '../api/utility.api'
import {
  UtilityManagementAnalytics,
  UtilityManagementSummary,
  UtilityRoomTable,
} from '../components'

export function UtilityManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [building, setBuilding] = useState('all')
  const [month, setMonth] = useState('9')
  const [loading, setLoading] = useState(false)
  const [generatingBills, setGeneratingBills] = useState(false)

  const [rooms, setRooms] = useState<UtilityManagementRoom[]>(MOCK_UTILITY_MANAGEMENT_ROOMS)
  const [summary, setSummary] = useState<UtilityManagementSummaryData | null>(null)
  const [analytics, setAnalytics] = useState<UtilityManagementAnalyticsData | null>(null)

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const payload = {
        building: building === 'all' ? undefined : building,
        month: Number(month),
        year: 2026,
      }

      const [roomsRes, summaryRes, analyticsRes] = await Promise.all([
        utilityApi.getRooms(payload),
        utilityApi.getSummary(payload),
        utilityApi.getAnalytics(payload),
      ])

      if (roomsRes && roomsRes.length > 0) {
        setRooms(roomsRes)
      }
      if (summaryRes) {
        setSummary(summaryRes)
      }
      if (analyticsRes) {
        setAnalytics(analyticsRes)
      }
    } catch {
      // Fallback already handled inside utilityApi
    } finally {
      setLoading(false)
    }
  }, [building, month])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleGenerateBills = async () => {
    if (!window.confirm(t('utilityManagement.bills.confirmGenerate', { month }))) {
      return
    }

    setGeneratingBills(true)
    try {
      const res = await utilityApi.generateBills({
        month,
        building: building === 'all' ? undefined : building,
      })
      notify(res.message || t('utilityManagement.bills.generateSuccess'), 'success')
    } catch {
      notify(t('utilityManagement.bills.generateError'), 'error')
    } finally {
      setGeneratingBills(false)
    }
  }

  const filteredRooms = rooms.filter(
    (room) => building === 'all' || room.building === building,
  )

  const trends = analytics?.trends
    ? analytics.trends.filter((trend) => trend.month <= Number(month))
    : MOCK_UTILITY_MANAGEMENT_TRENDS.filter((trend) => trend.month <= Number(month))

  const occupiedRoomsCount = summary?.occupiedRooms ?? (
    building === 'all'
      ? MOCK_UTILITY_OCCUPANCY.occupiedRooms
      : Math.round(MOCK_UTILITY_OCCUPANCY.occupiedRooms / UTILITY_MANAGEMENT_BUILDINGS.length)
  )

  const totalRoomsCount = summary?.totalRooms ?? (
    building === 'all'
      ? MOCK_UTILITY_OCCUPANCY.totalRooms
      : MOCK_UTILITY_OCCUPANCY.totalRooms / UTILITY_MANAGEMENT_BUILDINGS.length
  )

  return (
    <section className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app flex items-center gap-2 text-[22px] font-semibold">
          <Gauge className="text-primary" size={24} />
          {t('utilityManagement.title')}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-44">
            <Dropdown
              value={building}
              onChange={setBuilding}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allBuildings') },
                ...UTILITY_MANAGEMENT_BUILDINGS.map((value) => ({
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
                  {t('utilityManagement.month', { month: value, year: 2026 })}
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
            className="px-3"
            title="Làm mới dữ liệu từ cảm biến IoT"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </Button>

          <Button
            variant="primary"
            onClick={handleGenerateBills}
            disabled={generatingBills}
            className="flex items-center gap-2 whitespace-nowrap font-medium"
          >
            <FileCheck size={16} />
            <span>{t('utilityManagement.bills.generateBtn')}</span>
          </Button>
        </div>
      </header>

      <UtilityManagementSummary
        rooms={filteredRooms}
        occupiedRooms={occupiedRoomsCount}
        totalRooms={totalRoomsCount}
        locale={locale}
      />

      <UtilityManagementAnalytics
        rooms={filteredRooms}
        trends={trends}
        locale={locale}
      />

      <UtilityRoomTable rooms={filteredRooms} locale={locale} />
    </section>
  )
}
