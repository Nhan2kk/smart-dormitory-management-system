import type { ReactNode } from 'react'
import { STAT_CARD_COLUMNS } from './stat-card-columns'

/** Lưới thẻ thống kê co giãn theo số thẻ. */
export function StatCardGrid({
  count,
  children,
  className = '',
}: {
  count: number
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`grid shrink-0 gap-3 ${STAT_CARD_COLUMNS[Math.min(Math.max(count, 1), 6)]} ${className}`}
    >
      {children}
    </div>
  )
}
