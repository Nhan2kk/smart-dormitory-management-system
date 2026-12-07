import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from 'recharts'
import type {
  AdminDashboardRange,
  AdminDashboardTrendMetric,
  AdminDashboardTrendPoint,
} from '../../../common/types'
import { formatMoney, formatTrendLabel, toIntlLocale } from '../utils/format'
import { addDays, countDays, parseDateKey } from '../utils/period'
import { DashboardCard } from './DashboardCard'

/** Mẫu nét của chú thích, khớp với nét vẽ trên biểu đồ (liền: kỳ này, đứt: kỳ trước). */
function LegendSwatch({ dashed = false }: { dashed?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 4" className="h-1 w-5 shrink-0 overflow-visible">
      <line
        x1="0"
        y1="2"
        x2="20"
        y2="2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={dashed ? 1.5 : 2.5}
        strokeOpacity={dashed ? 0.45 : 1}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
    </svg>
  )
}

const METRICS: AdminDashboardTrendMetric[] = ['revenue', 'electricity', 'water']

const PREVIOUS_KEY = {
  revenue: 'previousRevenue',
  electricity: 'previousElectricity',
  water: 'previousWater',
} as const satisfies Record<AdminDashboardTrendMetric, keyof AdminDashboardTrendPoint>

const METRIC_TONE: Record<AdminDashboardTrendMetric, string> = {
  revenue: 'text-primary',
  electricity: 'text-accent',
  water: 'text-secondary',
}

type DashboardTrendCardProps = {
  range: AdminDashboardRange
  points: AdminDashboardTrendPoint[]
  /** false khi IoT service không trả được số liệu điện nước. */
  utilityAvailable?: boolean
  className?: string
}

/** Biểu đồ xu hướng doanh thu / điện / nước của kỳ đang lọc, kèm đường kỳ trước để so sánh. */
export function DashboardTrendCard({
  range,
  points,
  utilityAvailable = true,
  className,
}: DashboardTrendCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const [metric, setMetric] = useState<AdminDashboardTrendMetric>('revenue')
  const activeIndex = METRICS.indexOf(metric)

  // Kỳ trước: khoảng cùng độ dài nằm ngay trước kỳ đang lọc.
  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(date)
  const formatSpan = (from: Date, to: Date) =>
    from.getTime() === to.getTime() ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`
  const rangeStart = parseDateKey(range.from)
  const rangeDays = countDays(range.from, range.to)
  const currentSpan = formatSpan(rangeStart, parseDateKey(range.to))
  const previousSpan = formatSpan(addDays(rangeStart, -rangeDays), addDays(rangeStart, -1))

  const formatValue = (value: number) => {
    if (metric === 'revenue') return formatMoney(value, locale, t)
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
    return `${number} ${t(`dashboard.admin.trend.units.${metric}`)}`
  }

  // Đơn vị trục tung: doanh thu đổi thang (tỷ / triệu / đồng) theo giá trị lớn nhất để số trên trục gọn.
  const maxRevenue = Math.max(
    0,
    ...points.map((point) => Math.max(point.revenue, point.previousRevenue)),
  )
  const revenueScale =
    maxRevenue >= 1e9
      ? { size: 1e9, unit: 'revenueBillion' }
      : maxRevenue >= 1e6
        ? { size: 1e6, unit: 'revenueMillion' }
        : { size: 1, unit: 'revenue' }
  const axisUnit = t(
    `dashboard.admin.trend.axisUnits.${metric === 'revenue' ? revenueScale.unit : metric}`,
  )
  const formatTick = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
      metric === 'revenue' ? value / revenueScale.size : value,
    )

  const renderTooltip = ({
    active,
    payload,
    label,
  }: TooltipContentProps<TooltipValueType, string | number>) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-surface shadow-card-hover min-w-40 rounded-xl px-3 py-2 text-[13px]">
        <p className="text-app mb-1 font-semibold">
          {formatTrendLabel(String(label), range.granularity, locale)}
        </p>
        {payload.map((item) => {
          const isPrevious = item.dataKey === PREVIOUS_KEY[metric]
          return (
            <p key={String(item.dataKey)} className="flex items-center justify-between gap-4">
              <span className="text-app-muted flex items-center gap-1.5">
                <span className={METRIC_TONE[metric]}>
                  <LegendSwatch dashed={isPrevious} />
                </span>
                {t(`dashboard.admin.trend.${isPrevious ? 'previous' : 'current'}`)}
              </span>
              <span className="text-app font-semibold">{formatValue(Number(item.value))}</span>
            </p>
          )
        })}
      </div>
    )
  }

  const tabs = (
    <div className="bg-surface border-app-border relative grid shrink-0 grid-cols-3 rounded-xl border p-1">
      <span
        aria-hidden="true"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
        className="dashboard-segment-indicator is-solid absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg"
      />
      {METRICS.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={metric === item}
          onClick={() => setMetric(item)}
          className={`relative z-10 rounded-lg px-3.5 py-1 text-[13px] font-medium whitespace-nowrap ${metric === item ? 'text-on-primary' : 'text-app-muted hover:text-app'}`}
        >
          {t(`dashboard.admin.trend.metrics.${item}`)}
        </button>
      ))}
    </div>
  )

  const legend = (
    <ul
      className={`border-app-border hidden min-w-0 items-stretch rounded-xl border text-[13px] lg:flex ${METRIC_TONE[metric]}`}
    >
      {[
        { key: 'current', span: currentSpan, dashed: false },
        { key: 'previous', span: previousSpan, dashed: true },
      ].map((item) => (
        <li
          key={item.key}
          className="border-app-border flex min-w-0 items-center gap-1.5 px-3 py-1.5 whitespace-nowrap not-first:border-l"
        >
          <LegendSwatch dashed={item.dashed} />
          <span className="text-app">{t(`dashboard.admin.trend.${item.key}`)}</span>
          <span className="text-app-muted hidden xl:inline">({item.span})</span>
        </li>
      ))}
    </ul>
  )

  return (
    <DashboardCard
      title={t('dashboard.admin.trend.title')}
      headerExtra={
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          {legend}
          {tabs}
        </div>
      }
      className={className}
    >
      <div className={`relative h-full min-h-[220px] xl:min-h-0 ${METRIC_TONE[metric]}`}>
        {metric !== 'revenue' && !utilityAvailable && (
          <p className="text-app-muted bg-surface/80 absolute inset-0 z-10 grid place-items-center text-[13px]">
            {t('dashboard.admin.trend.utilityUnavailable')}
          </p>
        )}
        <span className="text-app-muted absolute top-0 left-0 text-[13px] font-medium">
          {axisUnit}
        </span>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 28, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="dashboard-trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity={0.32} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 4" className="stroke-app-border" />
            <XAxis
              dataKey="timestamp"
              axisLine={false}
              tickLine={false}
              minTickGap={24}
              tick={{ fontSize: 12 }}
              className="fill-app-muted"
              tickFormatter={(value) => formatTrendLabel(String(value), range.granularity, locale)}
            />
            <YAxis
              width={56}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12 }}
              className="fill-app-muted"
              tickFormatter={(value) => formatTick(Number(value))}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ stroke: 'currentColor', strokeOpacity: 0.5, strokeDasharray: '4 4' }}
              wrapperClassName="outline-none"
            />
            <Line
              type="monotone"
              dataKey={PREVIOUS_KEY[metric]}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="4 3"
              dot={false}
              activeDot={false}
              animationDuration={700}
            />
            <Area
              key={metric}
              type="monotone"
              dataKey={metric}
              stroke="currentColor"
              strokeWidth={2.5}
              fill="url(#dashboard-trend-fill)"
              dot={
                points.length <= 31
                  ? { r: 3.5, strokeWidth: 2, stroke: 'currentColor', className: 'fill-surface' }
                  : false
              }
              activeDot={{ r: 6, strokeWidth: 3, className: 'stroke-surface' }}
              animationDuration={800}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  )
}
