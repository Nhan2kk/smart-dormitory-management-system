import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  IotIncidentSeverity,
  IotIncidentStatus,
} from '../../../common/types/iot-incident.type'

const SEVERITY_STYLE: Record<IotIncidentSeverity, { className: string; icon: typeof Info }> = {
  DANGER: {
    className: 'border-rose-500/20 bg-rose-500/10 text-rose-500 font-bold',
    icon: AlertOctagon,
  },
  WARNING: {
    className: 'border-amber-500/20 bg-amber-500/10 text-amber-500 font-semibold',
    icon: AlertTriangle,
  },
  INFO: {
    className: 'border-blue-500/20 bg-blue-500/10 text-blue-500 font-semibold',
    icon: Info,
  },
}

const STATUS_STYLE: Record<IotIncidentStatus, { className: string; icon: typeof Info }> = {
  OPEN: { className: 'border-rose-500/20 bg-rose-500/10 text-rose-500 font-bold', icon: Clock },
  ACKNOWLEDGED: {
    className: 'border-amber-500/20 bg-amber-500/10 text-amber-500 font-semibold',
    icon: Clock,
  },
  RESOLVED: {
    className: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500 font-semibold',
    icon: CheckCircle2,
  },
}

const BADGE =
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs'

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
