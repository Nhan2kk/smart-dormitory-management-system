import { CalendarDays, ChevronDown, Gauge } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dropdown } from '../../../common/components'
import {
  MOCK_UTILITY_MANAGEMENT_ROOMS,
  MOCK_UTILITY_MANAGEMENT_TRENDS,
  MOCK_UTILITY_OCCUPANCY,
  UTILITY_MANAGEMENT_BUILDINGS,
} from '../../../mocks/utility-management.mock'
import {
  UtilityManagementAnalytics,
  UtilityManagementSummary,
  UtilityRoomTable,
} from '../components'

export function UtilityManagementPage() {
  const { t, i18n } = useTranslation()
  const [building, setBuilding] = useState('all')
  const [month, setMonth] = useState('9')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const rooms = MOCK_UTILITY_MANAGEMENT_ROOMS.filter(
    (room) => building === 'all' || room.building === building,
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
        </div>
      </header>

      <UtilityManagementSummary
        rooms={rooms}
        occupiedRooms={
          building === 'all'
            ? MOCK_UTILITY_OCCUPANCY.occupiedRooms
            : Math.round(MOCK_UTILITY_OCCUPANCY.occupiedRooms / UTILITY_MANAGEMENT_BUILDINGS.length)
        }
        totalRooms={
          building === 'all'
            ? MOCK_UTILITY_OCCUPANCY.totalRooms
            : MOCK_UTILITY_OCCUPANCY.totalRooms / UTILITY_MANAGEMENT_BUILDINGS.length
        }
        locale={locale}
      />

      <UtilityManagementAnalytics
        rooms={rooms}
        trends={MOCK_UTILITY_MANAGEMENT_TRENDS.filter((trend) => trend.month <= Number(month))}
        locale={locale}
      />

      <UtilityRoomTable rooms={rooms} locale={locale} />
    </section>
  )
}
