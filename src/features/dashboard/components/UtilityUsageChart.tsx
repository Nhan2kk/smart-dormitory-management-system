import { Droplets, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { UtilityTimeRange, UtilityUsageChartProps } from '../../../common/types'

type VisibleMetric = 'all' | 'electricity' | 'water'

const TIME_RANGES: UtilityTimeRange[] = ['day', 'week', 'month', 'year', 'custom']

export function UtilityUsageChart({ data }: UtilityUsageChartProps) {
  const { t, i18n } = useTranslation()
  const [visibleMetric, setVisibleMetric] = useState<VisibleMetric>('all')
  const [timeRange, setTimeRange] = useState<UtilityTimeRange>('week')
  const [startDate, setStartDate] = useState('2026-07-01')
  const [endDate, setEndDate] = useState('2026-08-02')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const electricityLabel = t('dashboard.electricity')
  const waterLabel = t('dashboard.water')
  const showElectricity = visibleMetric !== 'water'
  const showWater = visibleMetric !== 'electricity'

  const toggleMetric = (metric: Exclude<VisibleMetric, 'all'>) =>
    setVisibleMetric((current) => (current === metric ? 'all' : metric))

  const chartData = useMemo(() => {
    const source =
      timeRange === 'custom'
        ? data.history.filter((point) => {
            const timestamp = new Date(point.timestamp).getTime()
            const start = new Date(`${startDate}T00:00:00+07:00`).getTime()
            const end = new Date(`${endDate}T23:59:59+07:00`).getTime()
            return timestamp >= start && timestamp <= end
          })
        : data[timeRange]

    return source.map((point) => {
      const date = new Date(point.timestamp)
      let label = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(date)
      if (timeRange === 'day') {
        label = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)
      } else if (timeRange === 'week') {
        label = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date)
      } else if (timeRange === 'year') {
        label = new Intl.DateTimeFormat(locale, { month: 'short' }).format(date)
      }
      return { ...point, label }
    })
  }, [data, endDate, locale, startDate, timeRange])

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="bg-surface-muted flex rounded-lg p-1"
          role="group"
          aria-label={t('dashboard.metric')}
        >
          <button
            type="button"
            aria-pressed={showElectricity}
            onClick={() => toggleMetric('electricity')}
            className={`dashboard-chart-toggle flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-semibold ${showElectricity ? 'is-active' : 'text-app-muted'}`}
          >
            <Zap size={14} />
            {electricityLabel}
          </button>
          <button
            type="button"
            aria-pressed={showWater}
            onClick={() => toggleMetric('water')}
            className={`dashboard-chart-toggle flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-semibold ${showWater ? 'is-active' : 'text-app-muted'}`}
          >
            <Droplets size={14} />
            {waterLabel}
          </button>
        </div>

        <label className="text-app-muted flex items-center gap-2 text-[13px] font-semibold">
          <span>{t('dashboard.timeRange')}</span>
          <select
            value={timeRange}
            onChange={(event) => setTimeRange(event.target.value as UtilityTimeRange)}
            className="focus-token border-app-border bg-surface text-app rounded-lg border px-2.5 py-1.5 text-[13px]"
          >
            {TIME_RANGES.map((range) => (
              <option key={range} value={range}>
                {t(`dashboard.ranges.${range}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {timeRange === 'custom' && (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <label className="text-app-muted flex items-center gap-2 text-[13px]">
            {t('dashboard.fromDate')}
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="focus-token border-app-border bg-surface text-app rounded-md border px-2 py-1"
            />
          </label>
          <label className="text-app-muted flex items-center gap-2 text-[13px]">
            {t('dashboard.toDate')}
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="focus-token border-app-border bg-surface text-app rounded-md border px-2 py-1"
            />
          </label>
        </div>
      )}

      <div className="mt-2 min-h-[150px] flex-1" aria-label={`${electricityLabel} & ${waterLabel}`}>
        {chartData.length === 0 ? (
          <div className="bg-surface-muted text-app-muted grid h-full min-h-[150px] place-items-center rounded-lg text-[13px]">
            {t('dashboard.noChartData')}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} className="stroke-app-border" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                minTickGap={22}
                interval="preserveStartEnd"
                tick={{ fontSize: 11 }}
                className="[&_.recharts-cartesian-axis-tick-value]:fill-app-muted"
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10 }}
                className="[&_.recharts-cartesian-axis-tick-value]:fill-app-muted"
                width={42}
              />
              <Tooltip
                cursor={false}
                content={({ active, label, payload }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div className="border-app-border bg-surface min-w-44 rounded-lg border p-3 shadow-lg">
                      <p className="text-app mb-2 font-semibold">{label}</p>
                      <div className="space-y-1.5">
                        {payload.map((item) => (
                          <div
                            key={String(item.dataKey)}
                            className="flex items-center justify-between gap-4"
                          >
                            <span className="text-app-muted flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dataKey === 'electricity' ? 'bg-primary' : 'bg-accent'}`}
                              />
                              {item.name}
                            </span>
                            <strong className="text-app font-semibold">
                              {Number(item.value ?? 0).toLocaleString(locale)} {item.unit}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                }}
              />
              {showElectricity && (
                <Line
                  type="monotone"
                  dataKey="electricity"
                  name={electricityLabel}
                  unit=" kWh"
                  className="stroke-primary"
                  strokeWidth={3}
                  dot={
                    chartData.length <= 31
                      ? { r: 3, className: 'fill-surface stroke-primary', strokeWidth: 2 }
                      : false
                  }
                  activeDot={{ r: 6, className: 'fill-surface stroke-primary', strokeWidth: 3 }}
                  animationDuration={900}
                />
              )}
              {showWater && (
                <Line
                  type="monotone"
                  dataKey="water"
                  name={waterLabel}
                  unit=" m³"
                  className="stroke-accent"
                  strokeWidth={3}
                  dot={
                    chartData.length <= 31
                      ? { r: 3, className: 'fill-surface stroke-accent', strokeWidth: 2 }
                      : false
                  }
                  activeDot={{ r: 6, className: 'fill-surface stroke-accent', strokeWidth: 3 }}
                  animationDuration={1100}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </>
  )
}
