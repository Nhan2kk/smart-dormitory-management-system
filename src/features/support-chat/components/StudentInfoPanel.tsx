import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { ChatStudentContext } from '../../../common/types'
export function StudentInfoPanel({
  context,
  canCreateMaintenance,
  onCreateMaintenance,
}: {
  context: ChatStudentContext | null
  canCreateMaintenance: boolean
  onCreateMaintenance: () => void
}) {
  const { t, i18n } = useTranslation()
  if (!context) return null
  return (
    <aside className="bg-surface border-app-border app-scrollbar min-h-0 overflow-y-auto border-l p-4 text-sm">
      <h2 className="mb-4 font-semibold">{t('supportChat.studentInfo')}</h2>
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
