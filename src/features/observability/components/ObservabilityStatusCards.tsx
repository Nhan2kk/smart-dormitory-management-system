import { Activity, Database, Server } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { ObservabilityStatus } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import { localizeSystemText } from '../../../common/utils/system-text'

export function ObservabilityStatusCards({ status }: { status: ObservabilityStatus | null }) {
  const { t } = useTranslation()
  return (
    <StatCardGrid count={3}>
      {[
        { label: 'Redis', source: status?.redis, icon: Database },
        { label: t('observability.collector'), source: status?.collector, icon: Server },
        { label: t('observability.storage'), source: status?.storage, icon: Activity },
      ].map(({ label, source, icon }) => (
        <StatCard
          key={label}
          label={label}
          icon={icon}
          size="sm"
          decoration={false}
          value={t(`observability.sourceStates.${source?.status ?? 'UNKNOWN'}`)}
          tone={source?.status === 'UP' ? 'green' : source?.status === 'DOWN' ? 'red' : 'neutral'}
          note={
            source
              ? {
                  text: (
                    <span className="whitespace-normal">
                      {localizeSystemText(source.message, t)}
                    </span>
                  ),
                }
              : undefined
          }
          meta={[
            {
              label: t('observability.checkedAt'),
              value: formatDateTime(source?.checkedAt, { seconds: true }),
            },
          ]}
        />
      ))}
    </StatCardGrid>
  )
}
