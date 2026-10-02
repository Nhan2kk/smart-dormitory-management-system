import { CalendarDays, Droplets, WalletCards, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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

  const cards = [
    {
      key: 'total',
      Icon: isElectricity ? Zap : Droplets,
      iconClass: isElectricity ? 'soft-warning' : 'soft-primary',
      value: total != null ? `${number(total)} ${unit}` : t('common.noData'),
      detail:
        change != null ? t('studentUtilities.changeFromPrevious', { value: Math.abs(change) }) : '',
      detailClass: change != null && change <= 0 ? 'text-success' : 'text-danger',
    },
    {
      key: 'cost',
      Icon: WalletCards,
      iconClass: 'soft-warning',
      value:
        cost != null
          ? `${new Intl.NumberFormat(locale).format(cost)} ${t('studentUtilities.currency')}`
          : t('common.noData'),
      detail: '',
      detailClass: 'text-app-muted',
    },
    {
      key: 'highest',
      Icon: CalendarDays,
      iconClass: 'soft-danger',
      value: date(highest?.date),
      detail: highest ? `${number(getConsumption(highest))} ${unit}` : t('common.noData'),
      detailClass: 'text-danger',
    },
    {
      key: 'lowest',
      Icon: CalendarDays,
      iconClass: 'soft-success',
      value: date(lowest?.date),
      detail: lowest ? `${number(getConsumption(lowest))} ${unit}` : t('common.noData'),
      detailClass: 'text-success',
    },
  ] as const

  return (
    <div className="grid shrink-0 gap-3 mb-2 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ key, Icon, iconClass, value, detail, detailClass }) => (
        <section
          key={key}
          className="border-app-border bg-surface flex min-h-20 items-center gap-3 rounded-xl border p-3"
        >
          <span
            className={`${iconClass} flex h-11 w-11 shrink-0 items-center justify-center rounded-full`}
          >
            <Icon size={23} />
          </span>
          <div className="min-w-0">
            <p className="text-app-muted truncate">
              {t(`studentUtilities.overview.${key}`, {
                resource: t(`studentUtilities.${metric}`).toLocaleLowerCase(locale),
              })}
            </p>
            <strong className="text-app mt-0.5 block truncate text-sm font-semibold">
              {value}
            </strong>
            <p className={`mt-0.5 truncate ${detailClass}`}>{detail}</p>
          </div>
        </section>
      ))}
    </div>
  )
}
