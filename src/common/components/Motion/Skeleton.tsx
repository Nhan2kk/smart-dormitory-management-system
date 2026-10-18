import type { CSSProperties } from 'react'
import './motion.css'

/**
 * Một khối skeleton (xám, có dải sáng chạy ngang). Kích thước đặt bằng `className`; `style` cho
 * kích thước động (ví dụ chiều cao cột biểu đồ).
 */
export function Skeleton({
  className = 'h-4 w-full',
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return <span aria-hidden="true" style={style} className={`motion-skeleton block ${className}`} />
}

/**
 * Skeleton cho một khối nội dung đang tải: tiêu đề + vài dòng. Có `aria-busy` và nhãn đọc màn hình
 * để người dùng trình đọc màn hình biết đang tải.
 */
export function SkeletonCard({
  lines = 3,
  label,
  className = '',
}: {
  lines?: number
  label: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`border-app-border bg-surface space-y-2.5 rounded-xl border p-4 ${className}`}
    >
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  )
}

/** Các dòng skeleton cho bảng đang tải lần đầu (thay cho spinner). */
export function SkeletonTableRows({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row} aria-hidden="true">
          {Array.from({ length: columns }, (_, col) => (
            <td key={col} className="px-3 py-3">
              <Skeleton
                className={`h-3.5 ${col === 0 ? 'w-6' : (row + col) % 3 === 0 ? 'w-2/3' : 'w-full'}`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

/** Thẻ skeleton cho giao diện card trên mobile của bảng. */
export function SkeletonMobileCards({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="border-app-border bg-surface space-y-2 rounded-xl border p-3"
        >
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      ))}
    </>
  )
}
