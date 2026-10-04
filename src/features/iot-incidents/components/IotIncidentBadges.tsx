import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  IotIncidentSeverity,
  IotIncidentStatus,
} from '../../../common/types/iot-incident.type'

const SEVERITY_STYLE: Record<IotIncidentSeverity, { className: string; icon: typeof Info }> = {
  DANGER: {
    className: 'soft-danger',
    icon: AlertOctagon,
  },
  WARNING: {
    className: 'soft-warning',
    icon: AlertTriangle,
  },
  INFO: {
    className: 'soft-primary',
    icon: Info,
  },
}

const STATUS_STYLE: Record<IotIncidentStatus, { className: string; icon: typeof Info }> = {
  OPEN: {
    className: 'soft-danger',
    icon: Clock,
  },
  ACKNOWLEDGED: {
    className: 'soft-warning',
    icon: Clock,
  },
  RESOLVED: {
    className: 'soft-success',
    icon: CheckCircle2,
  },
}

const BADGE = 'status-badge gap-1'

export function IotSeverityBadge({ severity }: { severity: IotIncidentSeverity }) {
  const { t } = useTranslation()
  const style = SEVERITY_STYLE[severity] ?? SEVERITY_STYLE.INFO
  const Icon = style.icon
  return (
    <span className={`${BADGE} ${style.className}`}>
      <Icon size={12} /> {t(`iotIncidents.severities.${severity}`, { defaultValue: severity })}
    </span>
  )
}

export function IotStatusBadge({ status }: { status: IotIncidentStatus }) {
  const { t } = useTranslation()
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.OPEN
  const Icon = style.icon
  return (
    <span className={`${BADGE} ${style.className}`}>
      <Icon size={12} /> {t(`iotIncidents.statuses.${status}`, { defaultValue: status })}
    </span>
  )
}
