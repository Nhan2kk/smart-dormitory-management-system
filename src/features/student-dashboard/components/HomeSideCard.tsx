import { FileText, RefreshCw, WalletCards } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { Skeleton } from '../../../common/components/Motion'
import { formatDate } from '../../../common/utils/date'
import type { PaginatedResponse, StudentDebt, StudentDebtSummary } from '../../../common/types'
import type { StudentHomeState } from '../utils/home-state'

type Resource<T> = {
  data: T | null
  pending: boolean
  error: boolean
  allowed: boolean
  reload: () => void
}

type Props = {
  state: StudentHomeState
  debts: Resource<StudentDebtSummary>
  payments: Resource<PaginatedResponse<StudentDebt>>
}

/**
 * Thẻ bên phải khối thông báo, đổi theo trạng thái: đang ở thì xem khoản chờ thanh toán; không thuộc
 * đối tượng thì nêu điều kiện đợt; chưa đăng ký thì mời tìm hiểu quy trình.
 */
export function HomeSideCard({ state, debts, payments }: Props) {
  const { t, i18n } = useTranslation()
  const money = (amount: number) =>
    `${new Intl.NumberFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN').format(amount)} đ`

  if (state === 'notEligible') {
    return (
      <SideShell tone="warning" icon={<FileText size={30} />}>
        <h2 className="text-primary text-lg leading-6 font-bold">
          {t('studentPortal.home.wrongYearTitle')}
        </h2>
        <p className="text-app-muted mt-1.5">{t('studentPortal.home.wrongYearHint')}</p>
        <MoreLink to={ROUTE_PATHS.studentRequests}>{t('studentPortal.home.sendSupport')}</MoreLink>
      </SideShell>
    )
  }

  if (state !== 'resident' || !debts.allowed) {
    return (
      <SideShell tone="primary" icon={<FileText size={30} />}>
        <h2 className="text-primary text-lg font-bold">{t('studentPortal.home.readyTitle')}</h2>
        <p className="text-app-muted mt-1">{t('studentPortal.home.readyHint')}</p>
        <MoreLink to={ROUTE_PATHS.studentHelp}>{t('studentPortal.home.learnProcess')}</MoreLink>
      </SideShell>
    )
  }

  if (debts.pending) {
    return (
      <SideShell tone="success" icon={<WalletCards size={30} />}>
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="mt-2 h-4 w-3/4" />
      </SideShell>
    )
  }

  if (debts.error || !debts.data) {
    return (
      <SideShell tone="primary" icon={<WalletCards size={30} />}>
        <p className="text-app-muted">{t('studentPortal.home.loadFailed')}</p>
        <button
          type="button"
          onClick={debts.reload}
          className="text-primary mt-1 inline-flex items-center gap-1 text-sm font-semibold"
        >
          <RefreshCw size={14} /> {t('studentPortal.home.retry')}
        </button>
      </SideShell>
    )
  }

  const summary = debts.data
  if (summary.outstandingCount === 0) {
    return (
      <SideShell tone="success" icon={<WalletCards size={30} />}>
        <h2 className="text-success text-lg font-bold">
          {t('studentPortal.home.noOutstandingTitle')}
        </h2>
        <p className="text-app-muted mt-1">{t('studentPortal.home.noOutstandingHint')}</p>
      </SideShell>
    )
  }

  return (
    <SideShell tone="warning" icon={<WalletCards size={30} />}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-primary text-lg font-bold">
          {t('studentPortal.home.outstandingTitle')}
        </h2>
        {summary.overdueCount > 0 && (
          <span className="text-danger text-xs font-semibold">
            {t('studentPortal.home.overdue', { count: summary.overdueCount })}
          </span>
        )}
      </div>
      <p className="text-app-muted text-sm">
        {t('studentPortal.home.outstandingHint', {
          count: summary.outstandingCount,
          amount: money(summary.outstandingAmount),
        })}
      </p>
      <ul className="mt-2 space-y-1">
        {(payments.data?.content ?? []).map((debt) => (
          <li key={debt.id} className="flex items-center gap-2 text-sm">
            <span className="text-app min-w-0 flex-1 truncate">{debt.title}</span>
            {debt.dueDate && (
              <span className="text-app-muted shrink-0 text-xs">
                {t('studentPortal.home.dueOn', { date: formatDate(debt.dueDate) })}
              </span>
            )}
            <span className="text-app shrink-0 font-semibold">{money(debt.amount)}</span>
          </li>
        ))}
      </ul>
      <MoreLink to={ROUTE_PATHS.studentDebts}>{t('studentPortal.home.payNow')}</MoreLink>
    </SideShell>
  )
}

function SideShell({
  tone,
  icon,
  children,
}: {
  tone: 'primary' | 'success' | 'warning'
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <section className={`student-home-card student-home-side is-${tone}`}>
      <span className="student-home-side-icon">{icon}</span>
      <div className="min-w-0 flex-1 text-sm leading-relaxed">{children}</div>
    </section>
  )
}

function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="student-home-link mt-3">
      {children}
    </Link>
  )
}
