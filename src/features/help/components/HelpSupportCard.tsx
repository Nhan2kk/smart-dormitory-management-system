import { Bot, ClipboardList, Bell, ShieldCheck, Headset, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { PERMISSIONS } from '../../../common/constants'
import { rise } from '../../../common/components/Motion'
import type { HelpSupportCardProps } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { HelpIcon } from './HelpIcon'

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
    'help-support-link border-app-border text-app interactive-muted group flex items-center gap-3 rounded-xl border px-3 py-3 text-[13px] font-medium transition'
  return (
    <aside
      {...rise(
        2,
        'help-panel [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-app-border bg-surface shadow-card min-h-0 rounded-xl border p-4 lg:max-h-full lg:self-start lg:overflow-y-auto',
      )}
    >
      <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
        <HelpIcon icon={Headset} compact />
        {t('help.support')}
      </h2>
      <p className="text-app-muted mt-3 text-[13px]">{t(`help.supportDescription.${user.role}`)}</p>
      <div className="mt-4 flex flex-col gap-2">
        {canRequests && (
          <Link
            to={student ? ROUTE_PATHS.studentRequests : ROUTE_PATHS.supportMaintenanceRequests}
            className={linkClass}
          >
            <HelpIcon icon={ClipboardList} compact />
            <span className="flex-1">{t(student ? 'help.requests' : 'help.manageRequests')}</span>
            <ChevronRight size={16} className="text-primary shrink-0" aria-hidden="true" />
          </Link>
        )}
        <Link
          to={student ? ROUTE_PATHS.studentChatAssistant : ROUTE_PATHS.chatAssistant}
          className={linkClass}
        >
          <HelpIcon icon={Bot} tone={2} compact />
          <span className="flex-1">{t('help.assistant')}</span>
          <ChevronRight size={16} className="text-primary shrink-0" aria-hidden="true" />
        </Link>
        {(!student || hasPermission(user, PERMISSIONS.NOTIFICATION_READ)) && (
          <Link
            to={student ? ROUTE_PATHS.studentNotifications : ROUTE_PATHS.notifications}
            className={linkClass}
          >
            <HelpIcon icon={Bell} tone={4} compact />
            <span className="flex-1">{t('help.notifications')}</span>
            <ChevronRight size={16} className="text-accent shrink-0" aria-hidden="true" />
          </Link>
        )}
      </div>
      <details open className="border-app-border mt-4 border-t pt-3">
        <summary className="text-app cursor-pointer text-sm font-semibold">
          {t('help.prepare')}
        </summary>
        <ul className="text-app-muted mt-2 list-disc space-y-2 pl-4 text-[13px]">
          {[0, 1, 2].map((i) => (
            <li key={i}>{t(`help.prepareItems.${i}`)}</li>
          ))}
        </ul>
      </details>
      <p className="help-privacy mt-4 flex items-start gap-2 rounded-xl p-3 text-[13px]">
        <ShieldCheck size={20} className="shrink-0" aria-hidden="true" />
        {t('help.privacy')}
      </p>
    </aside>
  )
}
