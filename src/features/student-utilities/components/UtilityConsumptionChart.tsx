import { Droplets, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { UtilityChartPoint, UtilityChartRange, UtilityMetric } from '../../../common/types'

const ranges: UtilityChartRange[] = ['day', 'week', 'month']

export function UtilityConsumptionChart({
  metric,
  series,
  locale,
}: {
  metric: UtilityMetric
  series: Record<UtilityChartRange, UtilityChartPoint[]>
  locale: string
}) {
  const { t } = useTranslation()
  const [range, setRange] = useState<UtilityChartRange>('month')
  const Icon = metric === 'electricity' ? Zap : Droplets
  const dataKey = metric === 'electricity' ? 'electricityKwh' : 'waterLiter'
  const unit = metric === 'electricity' ? 'kWh' : t('studentUtilities.liter')
  const colorClass = metric === 'electricity' ? 'fill-warning' : 'fill-secondary'

  const data = useMemo(
    () =>
      series[range].map((point) => {
        const date = new Date(point.timestamp)
        const label =
          range === 'day'
            ? new Intl.DateTimeFormat(locale, {
                timeZone: 'Asia/Ho_Chi_Minh',
                hour: '2-digit',
                minute: '2-digit',
              }).format(date)
            : range === 'week'
              ? new Intl.DateTimeFormat(locale, {
                  timeZone: 'Asia/Ho_Chi_Minh',
                  weekday: 'short',
                }).format(date)
              : new Intl.DateTimeFormat(locale, {
                  timeZone: 'Asia/Ho_Chi_Minh',
                  day: '2-digit',
                  month: '2-digit',
                }).format(date)
        return { ...point, label }
      }),
    [locale, range, series],
  )

  return (
    <section className="border-app-border bg-surface flex min-h-56 flex-col rounded-xl border p-3 xl:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <Icon
            className={metric === 'electricity' ? 'text-warning' : 'text-secondary'}
            size={22}
          />
          {t(`studentUtilities.charts.${metric}`)}
        </h2>
        <div
          className="bg-surface-muted flex rounded-lg p-1"
          role="group"
          aria-label={t('studentUtilities.charts.range')}
        >
          {ranges.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={range === item}
              onClick={() => setRange(item)}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${range === item ? 'bg-primary text-on-primary' : 'text-app-muted interactive-muted'}`}
            >
              {t(`studentUtilities.ranges.${item}`)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-app-muted mt-1">{unit}</p>
      <div className="mt-1 min-h-36 flex-1 overflow-hidden xl:min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 6, right: 6, bottom: 18, left: metric === 'water' ? 2 : -16 }}
          >
            <CartesianGrid vertical={false} className="stroke-app-border" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={28}
              interval="preserveStartEnd"
              tick={{ fontSize: 11 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11 }}
              width={metric === 'water' ? 48 : 40}
            />
            <Tooltip
              formatter={(value) => [
                `${Number(value).toLocaleString(locale)} ${unit}`,
                t(`studentUtilities.${metric}`),
              ]}
            />
            <Bar
              dataKey={dataKey}
              className={colorClass}
              maxBarSize={20}
              radius={[3, 3, 0, 0]}
              animationDuration={700}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
