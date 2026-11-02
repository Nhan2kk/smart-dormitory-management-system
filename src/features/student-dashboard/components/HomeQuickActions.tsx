import { ChevronRight, CreditCard, Droplets, FilePlus2, Headset, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import type { StudentHomeState } from '../utils/home-state'

/** Thanh tiện ích nhanh; mục chưa dùng được (chưa có phòng, không thuộc đối tượng) hiện khóa. */
export function HomeQuickActions({ state }: { state: StudentHomeState }) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const hasRoom = state === 'resident'
  const actions = [
    {
      key: 'register',
      icon: FilePlus2,
      path: ROUTE_PATHS.studentRegisterDorm,
      permission: PERMISSIONS.REGISTRATION_READ,
      locked: state === 'notEligible',
      hint:
        state === 'notEligible'
          ? t('studentPortal.home.actions.notEligible')
          : state === 'notRegistered'
            ? t('studentPortal.home.actions.register.start')
            : t('studentPortal.home.actions.register.hint'),
    },
    {
      key: 'utilities',
      icon: Droplets,
      path: ROUTE_PATHS.studentUtilities,
      permission: PERMISSIONS.BILL_READ,
      locked: !hasRoom,
    },
    {
      key: 'payment',
      icon: CreditCard,
      path: ROUTE_PATHS.studentDebts,
      permission: PERMISSIONS.BILL_READ,
      locked: !hasRoom,
    },
    {
      key: 'support',
      icon: Headset,
      path: ROUTE_PATHS.studentRequests,
      permission: PERMISSIONS.MAINTENANCE_READ,
      locked: false,
    },
  ].filter((action) => hasPermission(user, action.permission))

  return (
    <nav className="student-home-actions" aria-label={t('studentDashboard.quickActions')}>
      {actions.map((action) => {
        const content = (
          <>
            <span className="student-home-action-icon">
              <action.icon size={22} strokeWidth={1.9} />
              {action.locked && (
                <span className="student-home-action-lock">
                  <Lock size={12} strokeWidth={2.6} />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="student-home-action-title">
                {t(`studentPortal.home.actions.${action.key}.title`)}
              </span>
              <span className="text-app-muted block truncate text-[13px]">
                {action.locked && action.key !== 'register'
                  ? t('studentPortal.home.actions.needsRoom')
                  : (action.hint ?? t(`studentPortal.home.actions.${action.key}.hint`))}
              </span>
            </span>
            {!action.locked && (
              <span className="student-home-action-arrow">
                <ChevronRight size={17} />
              </span>
            )}
          </>
        )
        return action.locked ? (
          <span key={action.key} aria-disabled className="student-home-action is-locked">
            {content}
          </span>
        ) : (
          <Link key={action.key} to={action.path} className="student-home-action">
            {content}
          </Link>
        )
      })}
    </nav>
  )
}
