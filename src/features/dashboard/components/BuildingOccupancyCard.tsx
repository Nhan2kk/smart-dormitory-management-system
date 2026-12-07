import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardBuilding } from '../../../common/types'
import { toIntlLocale } from '../utils/format'
import { DashboardCard } from './DashboardCard'

type OccupancyLevel = 'full' | 'normal' | 'low'

/** Gần đầy (≥ 95%) tô đỏ, còn nhiều chỗ (< 60%) tô vàng, còn lại dùng màu chính. */
const levelOf = (rate: number): OccupancyLevel =>
  rate >= 95 ? 'full' : rate < 60 ? 'low' : 'normal'

const LEVEL_BAR: Record<OccupancyLevel, string> = {
  full: 'bg-danger',
  normal: 'bg-primary',
  low: 'bg-warning',
}

const LEVELS: OccupancyLevel[] = ['full', 'normal', 'low']

const rateOf = (occupied: number, capacity: number) =>
  capacity ? Math.round((occupied / capacity) * 1000) / 10 : 0

/** Chỗ trống thật (giường AVAILABLE); chỉ ước lượng bằng sức chứa − đang ở khi BE cũ chưa trả `available`. */
const vacantOf = (item: AdminDashboardBuilding) =>
  item.available ?? Math.max(0, item.capacity - item.occupied)

type BuildingOccupancyCardProps = {
  buildings: AdminDashboardBuilding[]
  className?: string
}

/** Tổng lấp đầy toàn KTX + từng tòa (số giường, chỗ trống) + chú thích ngưỡng màu. */
export function BuildingOccupancyCard({ buildings, className }: BuildingOccupancyCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)

  // Tên từ API thường đã có tiền tố ("Tòa A"); chỉ thêm "Tòa" khi tên là mã ngắn như "A".
  const buildingLabel = (name: string) =>
    /^(tòa|toà|toa|nhà|building)\s/i.test(name.trim())
      ? name.trim()
      : t('dashboard.admin.buildings.building', { name })

  const totalOccupied = buildings.reduce((sum, item) => sum + item.occupied, 0)
  const totalCapacity = buildings.reduce((sum, item) => sum + item.capacity, 0)
  const totalVacant = buildings.reduce((sum, item) => sum + vacantOf(item), 0)
  const totalRate = rateOf(totalOccupied, totalCapacity)

  return (
    <DashboardCard
      title={t('dashboard.admin.buildings.title')}
      action={{ to: ROUTE_PATHS.buildings, label: t('dashboard.admin.buildings.viewAll') }}
      className={className}
    >
      <div className="flex h-full min-h-0 flex-col gap-2.5">
        <div className="bg-primary/8 flex shrink-0 items-center gap-3 rounded-xl px-3 py-2">
          <span className="bg-primary/15 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-xl">
            <Building2 size={22} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-app-muted truncate text-[13px]">
              {t('dashboard.admin.buildings.overall')}
            </p>
            <strong className="text-app block text-[22px] leading-tight font-bold tracking-tight">
              {number(totalRate, 1)}%
            </strong>
          </div>
          <div className="min-w-0 shrink-0 text-right">
            <p className="text-app text-[13px] font-medium">
              {t('dashboard.admin.buildings.beds', {
                occupied: number(totalOccupied),
                capacity: number(totalCapacity),
              })}
            </p>
            <p className="text-app-muted text-[12px]">
              {t('dashboard.admin.buildings.vacant', { count: totalVacant })}
            </p>
          </div>
        </div>

        {buildings.length === 0 ? (
          <p className="text-app-muted grid flex-1 place-items-center text-[13px]">
            {t('dashboard.admin.buildings.empty')}
          </p>
        ) : (
          <ul className="app-scrollbar -mr-1 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1 [&>li:first-child]:mt-auto [&>li:last-child]:mb-auto">
            {buildings.map((item) => {
              const rate = rateOf(item.occupied, item.capacity)
              return (
                <li
                  key={item.building}
                  title={t('dashboard.admin.buildings.vacant', { count: vacantOf(item) })}
                  className="grid shrink-0 grid-cols-[minmax(3.5rem,auto)_1fr_auto_auto] items-center gap-3"
                >
                  <span className="text-app truncate text-[13px] font-medium">
                    {buildingLabel(item.building)}
                  </span>
                  <div
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={rate}
                    aria-label={buildingLabel(item.building)}
                    className="bg-surface-muted h-2 overflow-hidden rounded-full"
                  >
                    <div
                      className={`h-full rounded-full ${LEVEL_BAR[levelOf(rate)]}`}
                      style={{ width: `${Math.min(rate, 100)}%` }}
                    />
                  </div>
                  <span className="text-app w-14 text-right text-[13px] font-semibold">
                    {number(rate, 1)}%
                  </span>
                  <span className="text-app-muted border-app-border border-l pl-3 text-[12px] whitespace-nowrap">
                    {t('dashboard.admin.buildings.beds', {
                      occupied: number(item.occupied),
                      capacity: number(item.capacity),
                    })}
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        <ul className="text-app-muted flex shrink-0 flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {LEVELS.map((level) => (
            <li key={level} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${LEVEL_BAR[level]}`} />
              {t(`dashboard.admin.buildings.levels.${level}`)}
            </li>
          ))}
        </ul>
      </div>
    </DashboardCard>
  )
}
