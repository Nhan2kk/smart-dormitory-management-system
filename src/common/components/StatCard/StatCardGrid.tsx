import type { ReactNode } from 'react'

// Tailwind cần class viết sẵn, không ghép chuỗi động.
const COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
  5: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5',
  6: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6',
}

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
    <div className={`grid shrink-0 gap-3 ${COLUMNS[Math.min(Math.max(count, 1), 6)]} ${className}`}>
      {children}
    </div>
  )
}
