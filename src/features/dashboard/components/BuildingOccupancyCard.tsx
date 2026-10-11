import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from 'recharts'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardBuilding } from '../../../common/types'
import { toIntlLocale } from '../utils/format'
import { DashboardCard } from './DashboardCard'

/** Gần đầy (≥ 95%) tô đỏ, còn nhiều chỗ (< 60%) tô vàng, còn lại dùng màu chính. */
const occupancyTone = (rate: number) =>
  rate >= 95 ? 'fill-danger' : rate < 60 ? 'fill-warning' : 'fill-primary'

type BuildingOccupancyCardProps = {
  buildings: AdminDashboardBuilding[]
  className?: string
}

export function BuildingOccupancyCard({ buildings, className }: BuildingOccupancyCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const data = buildings.map((item) => ({
    ...item,
    rate: item.capacity ? Math.round((item.occupied / item.capacity) * 1000) / 10 : 0,
  }))

  const renderTooltip = ({
    active,
    payload,
  }: TooltipContentProps<TooltipValueType, string | number>) => {
    const item = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined
    if (!item) return null
    return (
      <div className="bg-surface shadow-card-hover rounded-xl px-3 py-2 text-[13px]">
        <p className="text-app flex items-center gap-1.5 font-semibold">
          <svg aria-hidden="true" viewBox="0 0 8 8" className="h-2 w-2">
            <circle cx="4" cy="4" r="4" className={occupancyTone(item.rate)} />
          </svg>
          {t('dashboard.admin.buildings.building', { name: item.building })}
        </p>
        <p className="text-app-muted">
          {t('dashboard.admin.buildings.beds', {
            occupied: new Intl.NumberFormat(locale).format(item.occupied),
            capacity: new Intl.NumberFormat(locale).format(item.capacity),
          })}
        </p>
      </div>
    )
  }

  return (
    <DashboardCard
      title={t('dashboard.admin.buildings.title')}
      action={{ to: ROUTE_PATHS.buildings, label: t('dashboard.admin.buildings.viewAll') }}
      className={className}
    >
      <div className="h-full min-h-[220px] xl:min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 44, left: 0, bottom: 0 }}
          >
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis
              type="category"
              dataKey="building"
              width={56}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 13 }}
              className="fill-app-muted"
              tickFormatter={(value) => t('dashboard.admin.buildings.building', { name: value })}
            />
            <Tooltip content={renderTooltip} cursor={false} wrapperClassName="outline-none" />
            <Bar
              dataKey="rate"
              barSize={12}
              radius={6}
              background={{ className: 'fill-surface-muted', radius: 6 }}
              animationDuration={900}
              animationEasing="ease-out"
            >
              {data.map((item) => (
                <Cell key={item.building} className={occupancyTone(item.rate)} />
              ))}
              <LabelList
                dataKey="rate"
                position="right"
                offset={10}
                className="fill-app text-[13px] font-semibold"
                formatter={(value) => `${new Intl.NumberFormat(locale).format(Number(value))}%`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  )
}
