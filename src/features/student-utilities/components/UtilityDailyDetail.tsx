import { BarChart3, Clock3, Droplets, Gauge, WalletCards, Zap } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type {
  UtilityChartPoint,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'

type UtilityDailyDetailProps = {
  metric: UtilityMetric
  record?: UtilityConsumptionRecord
  series: UtilityChartPoint[]
  locale: string
}

export function UtilityDailyDetail({ metric, record, series, locale }: UtilityDailyDetailProps) {
  const { t } = useTranslation()
  const isElectricity = metric === 'electricity'
  const consumption = record
    ? isElectricity
      ? record.electricityConsumptionKwh
      : record.waterConsumptionM3
    : 0
  const amount = record ? (isElectricity ? record.electricityAmount : record.waterAmount) : null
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
  const formatDateTime = (value: string) => new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value))
  const formatHour = (value: string) => new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value))
  const data = useMemo(() => {
    return series.map((point) => ({
      timestamp: point.timestamp,
      value: isElectricity ? point.electricityKwh : point.waterLiter,
    }))
  }, [isElectricity, series])

  const measuredPoints = data.filter((point) => point.value > 0)
  const peakPoint = measuredPoints.reduce<(typeof data)[number] | undefined>(
    (best, point) => !best || point.value > best.value ? point : best, undefined,
  )
  const lowPoint = measuredPoints.reduce<(typeof data)[number] | undefined>(
    (best, point) => !best || point.value < best.value ? point : best, undefined,
  )

  const dateLabel = record
    ? new Intl.DateTimeFormat(locale, {
        timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date(`${record.date}T12:00:00+07:00`))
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
              disabled={item === 'halfHour'}
              aria-pressed={item === 'hour'}
              title={item === 'halfHour' ? 'Thiết bị chỉ gửi dữ liệu theo giờ' : undefined}
              className={`rounded-md px-3 py-1 font-medium ${item === 'hour' ? 'bg-primary text-on-primary' : 'text-app-muted opacity-50'}`}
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
              {record ? `${number(consumption, isElectricity ? 2 : 3)} ${isElectricity ? 'kWh' : 'm³'}` : t('common.noData')}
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
              {amount != null ? `${new Intl.NumberFormat(locale).format(amount)} ${t('studentUtilities.currency')}` : t('common.noData')}
            </strong>
          </div>
        </div>
      </div>

      <div className="min-h-24 flex-1 px-2 pt-1">
        {data.length === 0 ? (
          <div className="text-app-muted flex h-full items-center justify-center">{t('common.noData')}</div>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 6, bottom: 8, left: -18 }}>
            <CartesianGrid vertical={false} className="stroke-app-border" />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(value) => formatHour(String(value))}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
              interval="preserveStartEnd"
              tick={{ fontSize: 11 }}
            />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={44} />
            <Tooltip
              labelFormatter={(value) => formatDateTime(String(value))}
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
        )}
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2 px-3 pb-3 sm:grid-cols-4">
        <div className="border-app-border rounded-lg border p-2">
          <Clock3 className="text-danger" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.peakTime')}</p>
          <strong className="text-app font-semibold">{peakPoint ? formatDateTime(peakPoint.timestamp) : t('common.noData')}</strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <Clock3 className="text-success" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.lowTime')}</p>
          <strong className="text-app font-semibold">{lowPoint ? formatDateTime(lowPoint.timestamp) : t('common.noData')}</strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <Gauge className="text-warning" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.peakRate')}</p>
          <strong className="text-app font-semibold">
            {record ? `${number(peak)} ${rateUnit}` : t('common.noData')}
          </strong>
        </div>
        <div className="border-app-border rounded-lg border p-2">
          <BarChart3 className="text-primary" size={18} />
          <p className="text-app-muted mt-1">{t('studentUtilities.daily.averageRate')}</p>
          <strong className="text-app font-semibold">
            {record ? `${number(average)} ${rateUnit}` : t('common.noData')}
          </strong>
        </div>
      </div>
    </section>
  )
}
