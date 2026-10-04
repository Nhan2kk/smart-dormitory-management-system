import { ArrowDown, ArrowUp, Droplets, Leaf, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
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
    value == null
      ? t('common.noData')
      : `${new Intl.NumberFormat(locale).format(value)} ${t('studentUtilities.currency')}`
  const changeNote = (change: number | null) =>
    change == null
      ? undefined
      : {
          text: t('studentUtilities.changeFromPrevious', { value: Math.abs(change) }),
          icon: change < 0 ? ArrowDown : ArrowUp,
          tone: change < 0 ? ('green' as const) : ('red' as const),
        }
  const normal = summary.usageStatus === 'normal'

  return (
    <StatCardGrid count={3}>
      <StatCard
        tone="orange"
        icon={Zap}
        label={t('studentUtilities.electricity')}
        value={summary.electricityKwh.toLocaleString(locale)}
        unit="kWh"
        note={changeNote(summary.electricityChangePercent)}
        meta={[
          {
            label: t('studentUtilities.estimatedCost'),
            value: formatCurrency(summary.electricityCost),
          },
        ]}
      />
      <StatCard
        tone="blue"
        icon={Droplets}
        label={t('studentUtilities.water')}
        value={summary.waterM3.toLocaleString(locale)}
        unit="m³"
        note={changeNote(summary.waterChangePercent)}
        meta={[
          { label: t('studentUtilities.estimatedCost'), value: formatCurrency(summary.waterCost) },
        ]}
      />
      <StatCard
        tone={normal ? 'green' : 'orange'}
        icon={Leaf}
        label={t('studentUtilities.usageStatus')}
        value={t(`studentUtilities.status.${summary.usageStatus}`)}
        note={{ text: t('studentUtilities.statusHint') }}
      />
    </StatCardGrid>
  )
}
