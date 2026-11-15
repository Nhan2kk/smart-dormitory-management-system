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
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="bg-primary/8 flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5">
          <span className="bg-primary text-on-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
            <Building2 size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-app-muted truncate text-[13px]">
              {t('dashboard.admin.buildings.overall')}
            </p>
            <p className="text-app truncate text-[13px]">
              {t('dashboard.admin.buildings.beds', {
                occupied: number(totalOccupied),
                capacity: number(totalCapacity),
              })}
              <span className="text-app-muted">
                {' · '}
                {t('dashboard.admin.buildings.vacant', {
                  count: totalVacant,
                })}
              </span>
            </p>
          </div>
          <strong className="text-primary shrink-0 text-[22px] leading-tight font-semibold">
            {number(totalRate, 1)}%
          </strong>
        </div>

        {buildings.length === 0 ? (
          <p className="text-app-muted grid flex-1 place-items-center text-[13px]">
            {t('dashboard.admin.buildings.empty')}
          </p>
        ) : (
          <ul className="app-scrollbar -mr-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
            {buildings.map((item) => {
              const rate = rateOf(item.occupied, item.capacity)
              return (
                <li key={item.building} className="shrink-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-app truncate text-[13px] font-medium">
                      {buildingLabel(item.building)}
                    </span>
                    <span className="text-app shrink-0 text-[13px] font-semibold">
                      {number(rate, 1)}%
                    </span>
                  </div>
                  <div
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={rate}
                    aria-label={buildingLabel(item.building)}
                    className="bg-surface-muted mt-1.5 h-2 overflow-hidden rounded-full"
                  >
                    <div
                      className={`h-full rounded-full ${LEVEL_BAR[levelOf(rate)]}`}
                      style={{ width: `${Math.min(rate, 100)}%` }}
                    />
                  </div>
                  <div className="text-app-muted mt-1 flex justify-between gap-3 text-[13px]">
                    <span className="truncate">
                      {t('dashboard.admin.buildings.beds', {
                        occupied: number(item.occupied),
                        capacity: number(item.capacity),
                      })}
                    </span>
                    <span className="shrink-0">
                      {t('dashboard.admin.buildings.vacant', {
                        count: vacantOf(item),
                      })}
                    </span>
                  </div>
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
