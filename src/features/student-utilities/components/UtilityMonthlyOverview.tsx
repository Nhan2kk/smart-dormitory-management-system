import { ArrowDown, ArrowUp, CalendarDays, Droplets, WalletCards, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { UtilityConsumptionRecord, UtilityMetric, UtilitySummary } from '../../../common/types'

type UtilityMonthlyOverviewProps = {
  metric: UtilityMetric
  summary: UtilitySummary | null
  records: UtilityConsumptionRecord[]
  locale: string
}

export function UtilityMonthlyOverview({
  metric,
  summary,
  records,
  locale,
}: UtilityMonthlyOverviewProps) {
  const { t } = useTranslation()
  const isElectricity = metric === 'electricity'
  const getConsumption = (record: UtilityConsumptionRecord) =>
    isElectricity ? record.electricityConsumptionKwh : record.waterConsumptionM3
  const highest = records.reduce<UtilityConsumptionRecord | undefined>(
    (selected, record) =>
      !selected || getConsumption(record) > getConsumption(selected) ? record : selected,
    undefined,
  )
  const lowest = records.reduce<UtilityConsumptionRecord | undefined>(
    (selected, record) =>
      !selected || getConsumption(record) < getConsumption(selected) ? record : selected,
    undefined,
  )
  const total = summary ? (isElectricity ? summary.electricityKwh : summary.waterM3) : null
  const cost = summary ? (isElectricity ? summary.electricityCost : summary.waterCost) : null
  const change = summary
    ? isElectricity
      ? summary.electricityChangePercent
      : summary.waterChangePercent
    : null
  const unit = isElectricity ? 'kWh' : 'm³'
  const date = (value?: string) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          timeZone: 'Asia/Ho_Chi_Minh',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(`${value}T12:00:00+07:00`))
      : t('common.noData')
  const number = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: isElectricity ? 2 : 3 }).format(value)

  const resource = t(`studentUtilities.${metric}`).toLocaleLowerCase(locale)
  const label = (key: string) => t(`studentUtilities.overview.${key}`, { resource })

  return (
    <StatCardGrid count={4} className="mb-2">
      <StatCard
        size="sm"
        tone={isElectricity ? 'orange' : 'blue'}
        icon={isElectricity ? Zap : Droplets}
        label={label('total')}
        value={total != null ? number(total) : t('common.noData')}
        unit={total != null ? unit : undefined}
        note={
          change != null
            ? {
                text: t('studentUtilities.changeFromPrevious', { value: Math.abs(change) }),
                icon: change <= 0 ? ArrowDown : ArrowUp,
                tone: change <= 0 ? 'green' : 'red',
              }
            : undefined
        }
      />
      <StatCard
        size="sm"
        tone="violet"
        icon={WalletCards}
        label={label('cost')}
        value={cost != null ? new Intl.NumberFormat(locale).format(cost) : t('common.noData')}
        unit={cost != null ? t('studentUtilities.currency') : undefined}
      />
      <StatCard
        size="sm"
        tone="red"
        icon={CalendarDays}
        label={label('highest')}
        value={date(highest?.date)}
        note={{ text: highest ? `${number(getConsumption(highest))} ${unit}` : t('common.noData') }}
      />
      <StatCard
        size="sm"
        tone="green"
        icon={CalendarDays}
        label={label('lowest')}
        value={date(lowest?.date)}
        note={{ text: lowest ? `${number(getConsumption(lowest))} ${unit}` : t('common.noData') }}
      />
    </StatCardGrid>
  )
}
