import { Bot, ClipboardList, Bell, ShieldCheck, Headset } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { PERMISSIONS } from '../../../common/constants'
import { rise } from '../../../common/components/Motion'
import type { HelpSupportCardProps } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'

export function HelpSupportCard({ user }: HelpSupportCardProps) {
  const { t } = useTranslation()
  const student = user.role === 'STUDENT'
  const canRequests = student
    ? [
        PERMISSIONS.MAINTENANCE_READ,
        PERMISSIONS.ROOM_TRANSFER_READ,
        PERMISSIONS.ROOM_CHECKOUT_READ,
      ].some((p) => hasPermission(user, p))
    : hasPermission(user, PERMISSIONS.MAINTENANCE_READ)
  const linkClass =
    'border-app-border text-app interactive-muted flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-medium'
  return (
    <aside {...rise(2, 'border-app-border bg-surface self-start rounded-xl border p-4')}>
      <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
        <Headset size={18} className="text-primary" aria-hidden="true" />
        {t('help.support')}
      </h2>
      <p className="text-app-muted mt-3 text-[13px]">{t(`help.supportDescription.${user.role}`)}</p>
      <div className="mt-4 flex flex-col gap-2">
        {canRequests && (
          <Link
            to={student ? ROUTE_PATHS.studentRequests : ROUTE_PATHS.supportMaintenanceRequests}
            className={linkClass}
          >
            <ClipboardList size={17} aria-hidden="true" />
            {t(student ? 'help.requests' : 'help.manageRequests')}
          </Link>
        )}
        <Link
          to={student ? ROUTE_PATHS.studentChatAssistant : ROUTE_PATHS.chatAssistant}
          className={linkClass}
        >
          <Bot size={17} aria-hidden="true" />
          {t('help.assistant')}
        </Link>
        {(!student || hasPermission(user, PERMISSIONS.NOTIFICATION_READ)) && (
          <Link
            to={student ? ROUTE_PATHS.studentNotifications : ROUTE_PATHS.notifications}
            className={linkClass}
          >
            <Bell size={17} aria-hidden="true" />
            {t('help.notifications')}
          </Link>
        )}
      </div>
      <h3 className="text-app mt-5 text-sm font-semibold">{t('help.prepare')}</h3>
      <ul className="text-app-muted mt-2 list-disc space-y-2 pl-4 text-[13px]">
        {[0, 1, 2].map((i) => (
          <li key={i}>{t(`help.prepareItems.${i}`)}</li>
        ))}
      </ul>
      <p className="text-app-muted border-app-border mt-4 flex items-start gap-2 border-t pt-3 text-[13px]">
        <ShieldCheck size={16} className="shrink-0" aria-hidden="true" />
        {t('help.privacy')}
      </p>
    </aside>
  )
}
