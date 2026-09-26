import { ArrowDown, ArrowUp, Droplets, Leaf, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { UtilitySummary } from '../../../common/types'

export function UtilitySummaryCards({
  summary,
  locale,
}: {
  summary: UtilitySummary
  locale: string
}) {
  const { t } = useTranslation()
  const formatCurrency = (value: number | null) =>
    value == null ? t('common.noData') : `${new Intl.NumberFormat(locale).format(value)} ${t('studentUtilities.currency')}`
  const statusTone =
    summary.usageStatus === 'normal'
      ? { card: 'card-success', icon: 'soft-success', text: 'text-success' }
      : { card: 'card-primary', icon: 'soft-warning', text: 'text-warning' }

  const resources = [
    {
      key: 'electricity',
      Icon: Zap,
      iconClass: 'soft-warning',
      value: `${summary.electricityKwh.toLocaleString(locale)} kWh`,
      cost: summary.electricityCost,
      change: summary.electricityChangePercent,
    },
    {
      key: 'water',
      Icon: Droplets,
      iconClass: 'soft-primary',
      value: `${summary.waterM3.toLocaleString(locale)} m³`,
      cost: summary.waterCost,
      change: summary.waterChangePercent,
    },
  ] as const

  return (
    <div className="grid shrink-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {resources.map(({ key, Icon, iconClass, value, cost, change }) => {
        const decreased = change != null && change < 0
        return (
          <section
            key={key}
            className="border-app-border bg-surface flex min-h-24 items-center gap-3 rounded-xl border p-3"
          >
            <span
              className={`${iconClass} flex h-11 w-11 shrink-0 items-center justify-center rounded-full`}
            >
              <Icon size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-app font-semibold">{t(`studentUtilities.${key}`)}</p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <strong className="text-app text-[22px] font-semibold">{value}</strong>
                {change != null && <span
                  className={`flex items-center gap-1 ${decreased ? 'text-success' : 'text-danger'}`}
                >
                  {decreased ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
                  {t('studentUtilities.changeFromPrevious', { value: Math.abs(change) })}
                </span>}
              </div>
            </div>
            <div className="border-app-border hidden min-w-32 border-l pl-3 sm:block">
              <span className="text-app-muted">{t('studentUtilities.estimatedCost')}</span>
              <strong className="text-app mt-0.5 block text-sm font-semibold">
                {formatCurrency(cost)}
              </strong>
            </div>
          </section>
        )
      })}

      <section
        className={`${statusTone.card} border-app-border bg-surface flex min-h-24 items-center gap-3 rounded-xl border p-3 md:col-span-2 xl:col-span-1`}
      >
        <span
          className={`${statusTone.icon} flex h-11 w-11 shrink-0 items-center justify-center rounded-full`}
        >
          <Leaf size={24} />
        </span>
        <div>
          <p className={`${statusTone.text} font-medium`}>{t('studentUtilities.usageStatus')}</p>
          <strong className={`${statusTone.text} mt-0.5 block text-[22px] font-semibold`}>
            {t(`studentUtilities.status.${summary.usageStatus}`)}
          </strong>
          <p className="text-app-muted mt-0.5 hidden 2xl:block">
            {t('studentUtilities.statusHint')}
          </p>
        </div>
      </section>
    </div>
  )
}
