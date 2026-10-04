import { AlertOctagon, CheckCircle2, Clock, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { IotIncidentSummaryData } from '../../../common/types/iot-incident.type'

interface IotIncidentSummaryProps {
  summary: IotIncidentSummaryData
  /** Trạng thái đang lọc ('all' | OPEN | ACKNOWLEDGED | RESOLVED). */
  activeStatus?: string
  onStatusSelect?: (status: string) => void
}

export function IotIncidentSummary({
  summary,
  activeStatus,
  onStatusSelect,
}: IotIncidentSummaryProps) {
  const { t } = useTranslation()
  const select = (status: string) =>
    onStatusSelect ? () => onStatusSelect(activeStatus === status ? 'all' : status) : undefined

  return (
    <StatCardGrid count={4} className="mb-2">
      <StatCard
        tone="blue"
        icon={ShieldAlert}
        label={t('iotIncidents.summary.total')}
        value={summary.totalIncidents}
        note={{ text: t('iotIncidents.summary.totalHint') }}
        onClick={select('all')}
        active={activeStatus === 'all'}
      />
      <StatCard
        tone="red"
        icon={AlertOctagon}
        label={t('iotIncidents.summary.open')}
        value={summary.openIncidents}
        note={{
          icon: AlertOctagon,
          text: t('iotIncidents.summary.openHint', { count: summary.criticalDangerIncidents }),
        }}
        onClick={select('OPEN')}
        active={activeStatus === 'OPEN'}
      />
      <StatCard
        tone="orange"
        icon={Clock}
        label={t('iotIncidents.summary.acknowledged')}
        value={summary.acknowledgedIncidents}
        note={{ text: t('iotIncidents.summary.acknowledgedHint') }}
        onClick={select('ACKNOWLEDGED')}
        active={activeStatus === 'ACKNOWLEDGED'}
      />
      <StatCard
        tone="green"
        icon={CheckCircle2}
        label={t('iotIncidents.summary.resolved')}
        value={summary.resolvedIncidents}
        note={{ text: t('iotIncidents.summary.resolvedHint') }}
        onClick={select('RESOLVED')}
        active={activeStatus === 'RESOLVED'}
      />
    </StatCardGrid>
  )
}
