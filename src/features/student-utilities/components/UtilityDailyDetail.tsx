import { BarChart3, Clock3, Droplets, Gauge, WalletCards, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type {
  UtilityChartPoint,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'

type DetailInterval = 'hour' | 'halfHour'

type UtilityDailyDetailProps = {
  metric: UtilityMetric
  record?: UtilityConsumptionRecord
  series: UtilityChartPoint[]
  locale: string
}

export function UtilityDailyDetail({ metric, record, series, locale }: UtilityDailyDetailProps) {
  const { t } = useTranslation()
  const [interval, setInterval] = useState<DetailInterval>('hour')
  const isElectricity = metric === 'electricity'
  const consumption = record
    ? isElectricity
      ? record.electricityConsumptionKwh
      : record.waterConsumptionM3
    : 0
  const amount = record ? (isElectricity ? record.electricityAmount : record.waterAmount) : 0
  const average = record
    ? isElectricity
      ? record.electricityAverageKw
      : record.waterAverageLiterPerHour
    : 0
  const peak = record
    ? isElectricity
      ? record.electricityPeakKw
      : record.waterPeakLiterPerHour
    : 0
  const unit = isElectricity ? 'kWh' : 'L'
  const rateUnit = isElectricity ? 'kW' : t('studentUtilities.daily.literPerHour')
  const chartConsumption = isElectricity ? consumption : consumption * 1000

  const data = useMemo(() => {
    const rawValues = series.map((point) =>
      isElectricity ? point.electricityKwh : point.waterLiter / 1000,
    )
    const rawTotal = rawValues.reduce((sum, value) => sum + value, 0) || 1
    const scaled = series.map((point, index) => ({
      timestamp: point.timestamp,
      value: (rawValues[index] / rawTotal) * chartConsumption,
    }))
    const points =
      interval === 'halfHour'
        ? scaled
        : scaled.reduce<{ timestamp: string; value: number }[]>((result, point, index) => {
            if (index % 2 === 0) {
              result.push({ ...point })
            } else {
              result[result.length - 1].value += point.value
            }
            return result
          }, [])
    return points.map((point) => ({
      ...point,
      label: new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: interval === 'halfHour' ? '2-digit' : undefined,
      }).format(new Date(point.timestamp)),
    }))
  }, [chartConsumption, interval, isElectricity, locale, series])

  const dateLabel = record
    ? new Intl.DateTimeFormat(locale).format(new Date(`${record.date}T00:00:00`))
    : t('common.noData')
  const number = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)

  return (
    <section className="border-app-border bg-surface flex min-h-72 flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <BarChart3 className="text-primary" size={19} />
          {t('studentUtilities.daily.title', { date: dateLabel })}
        </h2>
        <div className="bg-surface-muted flex rounded-lg p-1">
          {(['hour', 'halfHour'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setInterval(item)}
              aria-pressed={interval === item}
              className={`rounded-md px-3 py-1 font-medium ${interval === item ? 'bg-primary text-on-primary' : 'text-app-muted interactive-muted'}`}
            >
              {t(`studentUtilities.daily.${item}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2 px-3">
        <div className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border p-2">
          <span
            className={
              isElectricity ? 'soft-warning rounded-full p-2' : 'soft-primary rounded-full p-2'
            }
          >
            {isElectricity ? <Zap size={20} /> : <Droplets size={20} />}
          </span>
          <div>
            <p className="text-app-muted">{t(`studentUtilities.${metric}`)}</p>
            <strong className="text-app text-sm font-semibold">
              {number(consumption, isElectricity ? 2 : 3)} {isElectricity ? 'kWh' : 'm³'}
            </strong>
          </div>
        </div>
        <div className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border p-2">
          <span className="soft-primary rounded-full p-2">
            <WalletCards size={20} />
          </span>
          <div>
            <p className="text-app-muted">{t('studentUtilities.estimatedCost')}</p>
            <strong className="text-app text-sm font-semibold">
              {new Intl.NumberFormat(locale).format(amount)} {t('studentUtilities.currency')}
            </strong>
          </div>
        </div>
      </div>

      <div className="min-h-24 flex-1 px-2 pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 6, bottom: 8, left: -18 }}>
            <CartesianGrid vertical={false} className="stroke-app-border" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={24}
              interval="preserveStartEnd"
              tick={{ fontSize: 11 }}
            />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={44} />
            <Tooltip
              formatter={(value) => [
                `${number(Number(value), 3)} ${unit}`,
                t(`studentUtilities.${metric}`),
              ]}
            />
            <Bar
              dataKey="value"
              className={isElectricity ? 'fill-warning' : 'fill-secondary'}
              maxBarSize={18}
              radius={[3, 3, 0, 0]}
              animationDuration={600}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2 px-3 pb-3 sm:grid-cols-4">
        <div className="border-app-border rounded-lg border p-2">
          <Clock3 className="text-danger" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.peakTime')}</p>
          <strong className="text-app font-semibold">18:00 – 22:00</strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <Clock3 className="text-success" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.lowTime')}</p>
          <strong className="text-app font-semibold">01:00 – 05:00</strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <Gauge className="text-warning" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.peakRate')}</p>
          <strong className="text-app font-semibold">
            {number(peak)} {rateUnit}
          </strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <BarChart3 className="text-primary" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.averageRate')}</p>
          <strong className="text-app font-semibold">
            {number(average)} {rateUnit}
          </strong>
        </div>
      </div>
    </section>
  )
}
