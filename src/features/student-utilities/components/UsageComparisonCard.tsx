import { BarChart3, Droplets, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { UtilityComparison } from '../../../common/types'

export function UsageComparisonCard({
  comparisons,
  locale,
}: {
  comparisons: UtilityComparison[]
  locale: string
}) {
  const { t } = useTranslation()
  return (
    <section className="border-app-border bg-surface rounded-xl border p-3">
      <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
        <BarChart3 className="text-primary" size={20} />
        {t('studentUtilities.comparison.title')}
      </h2>
      <div className="mt-2 divide-y divide-app-border">
        {comparisons.map((item) => {
          const Icon = item.metric === 'electricity' ? Zap : Droplets
          const unit = item.metric === 'electricity' ? 'kWh' : 'm³'
          const width = Math.min(
            100,
            (item.roomValue / Math.max(item.roomValue, item.averageValue)) * 88,
          )
          return (
            <div
              key={item.metric}
              className="grid items-center gap-2 py-2 first:pt-0 last:pb-0 sm:grid-cols-[88px_1fr_auto]"
            >
              <span className="text-app flex items-center gap-2 font-semibold">
                <Icon
                  className={item.metric === 'electricity' ? 'text-warning' : 'text-secondary'}
                  size={19}
                />
                {t(`studentUtilities.${item.metric}`)}
              </span>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <strong className="text-app">
                    {item.roomValue.toLocaleString(locale)} {unit}
                  </strong>
                  <span className="text-app-muted">
                    {t('studentUtilities.comparison.average', {
                      value: item.averageValue.toLocaleString(locale),
                      unit,
                    })}
                  </span>
                </div>
                <div className="bg-surface-muted mt-1 h-2 overflow-hidden rounded-full">
                  <div
                    className={
                      item.metric === 'electricity'
                        ? 'h-full rounded-full bg-warning'
                        : 'h-full rounded-full bg-secondary'
                    }
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
              <span className="soft-danger status-badge whitespace-nowrap">
                {t('studentUtilities.comparison.higher', { value: item.differencePercent })}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
