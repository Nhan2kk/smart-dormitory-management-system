import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

type DashboardCardProps = {
  title: ReactNode
  /** Nội dung bên phải tiêu đề (tab, chú thích...). */
  headerExtra?: ReactNode
  /** Liên kết "Xem tất cả" ở góc phải tiêu đề. */
  action?: { to: string; label: ReactNode }
  className?: string
  children: ReactNode
}

/** Thẻ nội dung của dashboard admin: không viền, tách nền bằng khoảng trắng và bóng mềm. */
export function DashboardCard({
  title,
  headerExtra,
  action,
  className = '',
  children,
}: DashboardCardProps) {
  return (
    <article
      className={`dashboard-card bg-surface flex min-h-0 min-w-0 flex-col rounded-2xl p-4 ${className}`}
    >
      <header className="mb-3 flex min-w-0 shrink-0 items-center justify-between gap-3">
        <h2 className="text-app truncate text-sm font-semibold">{title}</h2>
        {headerExtra}
        {action && (
          <Link
            to={action.to}
            className="text-app-muted hover:text-primary group flex shrink-0 items-center gap-1 text-[13px] font-medium"
          >
            {action.label}
            <ArrowRight size={14} />
          </Link>
        )}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </article>
  )
}
