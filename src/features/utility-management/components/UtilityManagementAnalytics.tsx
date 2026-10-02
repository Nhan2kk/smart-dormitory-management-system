import { BarChart3, Building2, Medal } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  UtilityManagementMonthlyTrend,
  UtilityManagementRoom,
  UtilityMetric,
} from '../../../common/types'

type UtilityManagementAnalyticsProps = {
  rooms: UtilityManagementRoom[]
  trends: UtilityManagementMonthlyTrend[]
  locale: string
}

const pieColors = [
  'fill-primary',
  'fill-secondary',
  'fill-warning',
  'fill-success',
  'fill-danger',
  'fill-accent',
]

export function UtilityManagementAnalytics({
  rooms = [],
  trends = [],
  locale,
}: UtilityManagementAnalyticsProps) {
  const { t } = useTranslation()
  const [metric, setMetric] = useState<UtilityMetric>('electricity')
  const isElectricity = metric === 'electricity'
  const valueOf = (room?: UtilityManagementRoom | null) =>
    room ? (isElectricity ? (room.electricityKwh ?? 0) : (room.waterM3 ?? 0)) : 0
  const unit = isElectricity ? 'kWh' : 'm³'
  const trendData = (trends || []).map((item) => ({
    label: t('utilityManagement.analytics.shortMonth', { month: item?.month ?? 1 }),
    value: item ? (isElectricity ? (item.electricityKwh ?? 0) : (item.waterM3 ?? 0)) : 0,
  }))
  const safeRooms = rooms || []
  const buildings = Array.from(new Set(safeRooms.map((room) => room?.building).filter(Boolean)))
  const buildingData = buildings.map((building) => ({
    building,
    value: safeRooms
      .filter((room) => room?.building === building)
      .reduce((sum, room) => sum + valueOf(room), 0),
  }))
  const total = buildingData.reduce((sum, item) => sum + item.value, 0)
  const topRooms = [...safeRooms].sort((left, right) => valueOf(right) - valueOf(left)).slice(0, 5)
  const maximum = topRooms.length > 0 && topRooms[0] ? valueOf(topRooms[0]) || 1 : 1

  const metricToggle = (
    <div className="bg-surface-muted flex rounded-lg p-1">
      {(['electricity', 'water'] as const).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => setMetric(item)}
          className={`rounded-md px-3 py-1 font-medium ${metric === item ? 'bg-primary text-on-primary' : 'text-app-muted interactive-muted'}`}
        >
          {t(`utilityManagement.${item}`)}
        </button>
      ))}
    </div>
  )

  return (
    <div className="grid shrink-0 mb-2 gap-3 xl:min-h-0 xl:flex-[0.8] xl:grid-cols-12">
      <article className="border-app-border bg-surface flex min-h-56 flex-col rounded-xl border p-3 xl:col-span-5 xl:min-h-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="text-primary" size={19} />
            {t('utilityManagement.analytics.monthlyOutput')}
          </h2>
          {metricToggle}
        </div>
        <div className="mt-1 min-h-36 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData} margin={{ top: 10, right: 6, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} className="stroke-app-border" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={52} />
              <Tooltip
                formatter={(value) => [
                  `${Number(value).toLocaleString(locale)} ${unit}`,
                  t(`utilityManagement.${metric}`),
                ]}
              />
              <Bar
                dataKey="value"
                className={isElectricity ? 'fill-primary' : 'fill-secondary'}
                radius={[5, 5, 0, 0]}
                maxBarSize={44}
                animationDuration={600}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>

      <article className="border-app-border bg-surface flex min-h-56 flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <Building2 className="text-primary" size={19} />
          {t('utilityManagement.analytics.byBuilding')}
        </h2>
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(120px,1fr)_auto] items-center">
          <div className="relative h-full min-h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={buildingData}
                  dataKey="value"
                  innerRadius="54%"
                  outerRadius="78%"
                  stroke="none"
                >
                  {buildingData.map((item, index) => (
                    <Cell key={item.building} className={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${Number(value).toLocaleString(locale)} ${unit}`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <strong className="text-app text-sm font-semibold">
                {total.toLocaleString(locale, { maximumFractionDigits: 1 })}
              </strong>
              <span className="text-app-muted">{unit}</span>
            </div>
          </div>
          <div className="space-y-1.5 pr-2">
            {buildingData.map((item, index) => (
              <div key={item.building} className="flex items-center justify-between gap-3">
                <span className="text-app flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${pieColors[index % pieColors.length].replace('fill-', 'bg-')}`}
                  />
                  {t('utilityManagement.building', { name: item.building })}
                </span>
                <strong className="text-app font-semibold">
                  {total ? Math.round((item.value / total) * 100) : 0}%
                </strong>
              </div>
            ))}
          </div>
        </div>
      </article>

      <article className="border-app-border bg-surface flex min-h-56 flex-col rounded-xl border p-3 xl:col-span-4 xl:min-h-0">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <Medal className="text-primary" size={19} />
          {t('utilityManagement.analytics.topRooms')}
        </h2>
        <div className="mt-2 flex min-h-0 flex-1 flex-col justify-around gap-1.5">
          {topRooms.map((room, index) => (
            <div key={room.id} className="grid grid-cols-[24px_52px_1fr_auto] items-center gap-2">
              <span className="soft-primary grid h-6 w-6 place-items-center rounded-full">
                {index + 1}
              </span>
              <strong className="text-app font-semibold">{room.room}</strong>
              <div className="bg-surface-muted h-2 overflow-hidden rounded-full">
                <div
                  className={
                    isElectricity
                      ? 'h-full rounded-full bg-primary'
                      : 'h-full rounded-full bg-secondary'
                  }
                  style={{ width: `${(valueOf(room) / maximum) * 100}%` }}
                />
              </div>
              <span className="text-app min-w-20 text-right font-medium">
                {valueOf(room).toLocaleString(locale, { maximumFractionDigits: 1 })} {unit}
              </span>
            </div>
          ))}
        </div>
      </article>
    </div>
  )
}
