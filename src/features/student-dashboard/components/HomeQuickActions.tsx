import { ChevronRight, CreditCard, Droplets, FilePlus2, Headset, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type { StudentDebtSummary } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import type { StudentHomeState } from '../utils/home-state'

type ActionKey = 'register' | 'utilities' | 'payment' | 'support'

/**
 * Thanh tiện ích nhanh. Ô liên quan việc đang cần làm (đăng ký khi chưa có phòng, thanh toán khi có
 * khoản chờ) được đưa lên đầu và làm nổi. Ô chưa dùng được vẫn bấm được và dẫn tới trang đăng ký.
 */
export function HomeQuickActions({
  state,
  debts,
}: {
  state: StudentHomeState
  debts?: StudentDebtSummary | null
}) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const hasRoom = state === 'resident'
  const hasDebt = hasRoom && (debts?.outstandingCount ?? 0) > 0
  const featured: ActionKey | null =
    state === 'notRegistered' ? 'register' : hasDebt ? 'payment' : null
  // Chưa có phòng: ô bị khóa dẫn tới trang đăng ký (hoặc theo dõi hồ sơ khi đang chờ duyệt).
  const unlockPath = ROUTE_PATHS.studentRegisterDorm
  const actions = (
    [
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
        badge: hasDebt ? debts?.outstandingCount : undefined,
      },
      {
        key: 'support',
        icon: Headset,
        path: ROUTE_PATHS.studentRequests,
        permission: PERMISSIONS.MAINTENANCE_READ,
        locked: false,
      },
    ] as Array<{
      key: ActionKey
      icon: typeof FilePlus2
      path: string
      permission: string
      locked: boolean
      hint?: string
      badge?: number
    }>
  )
    .filter((action) => hasPermission(user, action.permission))
    .sort((a, b) => Number(b.key === featured) - Number(a.key === featured))

  return (
    <nav className="student-home-actions" aria-label={t('studentDashboard.quickActions')}>
      {actions.map((action) => {
        const lockedHint =
          action.key === 'register'
            ? action.hint
            : state === 'notEligible'
              ? t('studentPortal.home.actions.needsRoom')
              : t('studentPortal.home.nextStep.unlockByRegister')
        return (
          <Link
            key={action.key}
            to={action.locked ? unlockPath : action.path}
            aria-describedby={action.locked ? `home-action-${action.key}-hint` : undefined}
            className={`student-home-action ${action.locked ? 'is-locked' : ''} ${
              action.key === featured ? 'is-featured' : ''
            }`}
          >
            <span className="student-home-action-icon">
              <action.icon size={22} strokeWidth={1.9} />
              {action.locked && (
                <span className="student-home-action-lock">
                  <Lock size={12} strokeWidth={2.6} />
                </span>
              )}
              {action.badge ? (
                <span className="student-home-action-badge">{action.badge}</span>
              ) : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="student-home-action-title">
                {t(`studentPortal.home.actions.${action.key}.title`)}
              </span>
              <span
                id={`home-action-${action.key}-hint`}
                className="student-home-action-hint text-app-muted block text-[13px]"
              >
                {action.locked
                  ? lockedHint
                  : (action.hint ?? t(`studentPortal.home.actions.${action.key}.hint`))}
              </span>
            </span>
            <span className="student-home-action-arrow">
              <ChevronRight size={17} />
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
