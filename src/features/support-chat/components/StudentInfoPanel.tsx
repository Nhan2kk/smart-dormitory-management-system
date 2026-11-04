import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { ChatStudentContext } from '../../../common/types'
import { ChatAvatar } from './ChatAvatar'
export function StudentInfoPanel({
  context,
  avatarUrl,
  canCreateMaintenance,
  onCreateMaintenance,
}: {
  context: ChatStudentContext | null
  avatarUrl?: string | null
  canCreateMaintenance: boolean
  onCreateMaintenance: () => void
}) {
  const { t, i18n } = useTranslation()
  if (!context) return null
  return (
    <aside className="bg-surface text-[13px]">
      <div className="border-app-border mb-4 flex items-center gap-3 border-b pb-4">
        <ChatAvatar name={context.studentName} url={avatarUrl} />
        <div>
          <p className="text-[14px] font-semibold">{context.studentName}</p>
          <p className="text-app-muted mt-0.5">{context.studentCode}</p>
        </div>
      </div>
      <dl className="space-y-3">
        <div>
          <dt className="text-app-muted text-xs">{t('supportChat.studentCode')}</dt>
          <dd>{context.studentCode}</dd>
        </div>
        <div>
          <dt className="text-app-muted text-xs">{t('supportChat.room')}</dt>
          <dd>
            {context.roomCode
              ? `${context.roomCode} · ${context.buildingName ?? ''}`
              : t('supportChat.noRoom')}
          </dd>
        </div>
        {context.phone && (
          <div>
            <dt className="text-app-muted text-xs">{t('supportChat.phone')}</dt>
            <dd>{context.phone}</dd>
          </div>
        )}
        <div>
          <dt className="text-app-muted text-xs">{t('supportChat.registration')}</dt>
          <dd>
            {context.registration ? (
              <Link className="text-primary underline" to={ROUTE_PATHS.registrationApplications}>
                {t(`supportChat.registrationStatuses.${context.registration.status}`, {
                  defaultValue: t('supportChat.registration'),
                })}
              </Link>
            ) : (
              t('supportChat.restricted')
            )}
          </dd>
        </div>
        <div>
          <dt className="text-app-muted text-xs">{t('supportChat.debt')}</dt>
          <dd>
            {context.outstandingAmount === null
              ? t('supportChat.restricted')
              : new Intl.NumberFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                }).format(context.outstandingAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-app-muted text-xs">{t('supportChat.maintenance')}</dt>
          <dd>
            {context.maintenanceRequests?.length
              ? context.maintenanceRequests.map((r) => (
                  <Link
                    key={r.id}
                    className="text-primary mt-2 block underline"
                    to={ROUTE_PATHS.supportMaintenanceRequests}
                  >
                    {r.title}
                  </Link>
                ))
              : t('supportChat.restricted')}
          </dd>
        </div>
      </dl>
      {canCreateMaintenance && context.roomCode && (
        <button className="support-button mt-4" onClick={onCreateMaintenance}>
          {t('supportChat.createMaintenance')}
        </button>
      )}
    </aside>
  )
}
