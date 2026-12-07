import { Droplets, PlugZap, ShieldCheck, WifiOff, Zap, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardIncident, IotIncidentType } from '../../../common/types'
import { useNow } from '../../../common/hooks/useNow'
import { formatNotificationTime } from '../../../common/utils/relativeTime'
import { DashboardCard } from './DashboardCard'

const MAX_VISIBLE = 4

const TYPE_ICONS: Partial<Record<IotIncidentType, LucideIcon>> = {
  LEAK_SUSPECTED: Droplets,
  WATER_ABNORMAL_HIGH: Droplets,
  DEVICE_OFFLINE: WifiOff,
  OVERLOAD: PlugZap,
}

const SEVERITY_CLASS = {
  DANGER: 'soft-danger',
  WARNING: 'soft-warning',
  INFO: 'bg-primary/10 text-primary',
} as const

type OpenIncidentsCardProps = {
  incidents: AdminDashboardIncident[]
  total: number
  className?: string
}

/** Tối đa 4 sự cố IoT chưa xử lý, ưu tiên mức nguy hiểm. */
export function OpenIncidentsCard({ incidents, total, className }: OpenIncidentsCardProps) {
  const { t, i18n } = useTranslation()
  const now = useNow(30_000)
  const visible = incidents.slice(0, MAX_VISIBLE)

  return (
    <DashboardCard
      title={t('dashboard.admin.incidents.title')}
      action={{
        to: ROUTE_PATHS.iotIncidents,
        label: t('dashboard.admin.incidents.viewAll', { count: total }),
      }}
      className={className}
    >
      {visible.length === 0 ? (
        <div className="text-app-muted flex h-full flex-col items-center justify-center gap-2">
          <ShieldCheck size={28} className="text-success" />
          <span className="text-[13px]">{t('dashboard.admin.incidents.empty')}</span>
        </div>
      ) : (
        <ul className="divide-app-border app-scrollbar -mr-1 flex h-full flex-col divide-y overflow-y-auto pr-1">
          {visible.map((incident) => {
            const Icon = TYPE_ICONS[incident.type] ?? Zap
            return (
              <li key={incident.id} className="flex-1">
                <Link
                  to={ROUTE_PATHS.iotIncidents}
                  className="hover:bg-surface-muted flex h-full items-center gap-3 rounded-xl px-2 py-0.5"
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${SEVERITY_CLASS[incident.severity]}`}
                  >
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-app block truncate text-[13px] leading-snug font-semibold">
                      {t(`iotIncidents.types.${incident.type}`)}
                    </span>
                    <span className="text-app-muted block truncate text-[12px] leading-snug">
                      {t('dashboard.admin.incidents.room', { code: incident.roomCode })} ·{' '}
                      {t(`iotIncidents.severities.${incident.severity}`)}
                    </span>
                  </span>
                  <span className="text-app-muted shrink-0 text-[12px]">
                    {formatNotificationTime(incident.detectedAt, i18n.resolvedLanguage, now)}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </DashboardCard>
  )
}
