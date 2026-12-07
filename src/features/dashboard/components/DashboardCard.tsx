import { ArrowRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

type DashboardCardProps = {
  title: ReactNode
  /** Icon nét mảnh đứng trước tiêu đề, tô màu hệ thống. */
  icon?: LucideIcon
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
  icon: Icon,
  headerExtra,
  action,
  className = '',
  children,
}: DashboardCardProps) {
  return (
    <article
      className={`dashboard-card bg-surface flex min-h-0 min-w-0 flex-col rounded-2xl p-4 ${className}`}
    >
      <header className="mb-3 flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-app flex min-w-0 items-center gap-2.5 text-[15px] font-semibold">
          {Icon && <Icon size={20} strokeWidth={1.9} className="text-primary shrink-0" />}
          <span className="truncate">{title}</span>
        </h2>
        {headerExtra}
        {action && (
          <Link
            to={action.to}
            className="text-app-muted hover:text-primary group flex shrink-0 items-center gap-1 text-[13px] font-medium"
          >
            {action.label}
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </article>
  )
}
