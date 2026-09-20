import { AlertTriangle, BellRing, CircleAlert, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { UtilityAlert } from '../../../common/types'

const alertTone = {
  danger: { Icon: CircleAlert, className: 'soft-danger' },
  warning: { Icon: AlertTriangle, className: 'soft-warning' },
  info: { Icon: Info, className: 'soft-primary' },
} as const

export function UtilityInsights({ alerts, locale }: { alerts: UtilityAlert[]; locale: string }) {
  const { t } = useTranslation()
  const formatTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  return (
    <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border p-3">
      <h2 className="text-app flex shrink-0 items-center gap-2 text-sm font-semibold">
        <BellRing className="text-primary" size={20} />
        {t('studentUtilities.alerts.title')}
      </h2>
      <div className="app-scrollbar mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {alerts.map((alert) => {
          const { Icon, className } = alertTone[alert.tone]
          return (
            <article key={alert.id} className={`${className} flex gap-2 rounded-lg p-2`}>
              <Icon className="mt-0.5 shrink-0" size={19} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="font-semibold">
                    {t(`studentUtilities.alerts.${alert.titleKey}`)}
                  </strong>
                  <time className="text-app-muted text-[13px]">{formatTime(alert.occurredAt)}</time>
                </div>
                <p className="text-app-muted mt-0.5">
                  {t(`studentUtilities.alerts.${alert.descriptionKey}`)}
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
