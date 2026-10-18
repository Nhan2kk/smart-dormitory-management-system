import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { STAT_CARD_COLUMNS } from '../StatCard/stat-card-columns'
import { Skeleton } from './Skeleton'

/*
 * Các khối khung chờ (wireframe) để ghép khung tải toàn trang cho màn sinh viên. Mỗi khối dùng cùng
 * khung viền/khoảng cách với thành phần thật để khi có dữ liệu trang không bị nhảy.
 */

const CARD = 'border-app-border bg-surface rounded-xl border'

/** Khung gốc của trang đang tải: có `aria-busy` và nhãn đọc màn hình "Đang tải". */
export function PageSkeleton({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">
        {t('common.loading')}
      </span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  )
}

/** Header trang: tiêu đề thật (giữ nhận diện trang) + các nút bên phải dạng skeleton. */
export function SkeletonPageHeader({
  title,
  actions = [],
  subtitle = false,
  className = '',
}: {
  title: ReactNode
  /** Bề rộng từng nút bên phải, ví dụ ['w-24', 'w-10']. */
  actions?: string[]
  subtitle?: boolean
  /** Ví dụ `h-14` để khớp chiều cao header của trang thật. */
  className?: string
}) {
  return (
    <header
      className={`flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 ${className}`}
    >
      <div className="min-w-0">
        <h1 className="text-app text-[22px] font-semibold">{title}</h1>
        {subtitle && <Skeleton className="mt-1 h-3.5 w-64" />}
      </div>
      {actions.length > 0 && (
        <div className="flex gap-2">
          {actions.map((width, i) => (
            <Skeleton key={i} className={`h-10 rounded-lg ${width}`} />
          ))}
        </div>
      )}
    </header>
  )
}

/** Dải thông báo một dòng (banner). */
export function SkeletonBanner({ className = '' }: { className?: string }) {
  return (
    <div className={`${CARD} flex h-11 shrink-0 items-center gap-3 px-4 ${className}`}>
      <Skeleton className="h-4 w-4 shrink-0" />
      <Skeleton className="h-3.5 w-2/3" />
    </div>
  )
}

/** Lưới thẻ số liệu, cùng số cột và cỡ (`md`/`sm`) với `StatCardGrid` + `StatCard`. */
export function SkeletonStatCards({
  count = 4,
  size = 'md',
  className = '',
}: {
  count?: number
  size?: 'md' | 'sm'
  className?: string
}) {
  const compact = size === 'sm'
  return (
    <div
      className={`grid shrink-0 gap-3 ${STAT_CARD_COLUMNS[Math.min(Math.max(count, 1), 6)]} ${className}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={`${CARD} flex items-center gap-3 ${compact ? 'p-3' : 'px-4 py-3.5'}`}
        >
          <Skeleton className={`shrink-0 rounded-xl ${compact ? 'h-10 w-10' : 'h-12 w-12'}`} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-3/4 max-w-24" />
            <Skeleton className="h-6 w-4/5 max-w-32" />
            <Skeleton className="h-5 w-1/2 max-w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Khung bảng: (tùy chọn) hàng tab, hàng tiêu đề, các dòng và thanh phân trang. Trên màn nhỏ hiện thẻ
 * thay cho dòng giống `DataTable`.
 */
export function SkeletonTablePanel({
  columns = 6,
  rows = 7,
  tabs = 0,
  toolbar = false,
  className = '',
}: {
  columns?: number
  rows?: number
  tabs?: number
  toolbar?: boolean
  className?: string
}) {
  return (
    <div
      className={`${CARD} flex min-h-[420px] min-w-0 flex-col overflow-hidden md:min-h-0 ${className}`}
    >
      {tabs > 0 && (
        <div className="border-app-border flex shrink-0 gap-4 border-b px-4 py-3.5">
          {Array.from({ length: tabs }, (_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
      )}
      {toolbar && (
        <div className="border-app-border flex shrink-0 flex-wrap gap-2 border-b p-3">
          <Skeleton className="h-10 min-w-48 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-32 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
        </div>
      )}
      <div className="hidden min-h-0 flex-1 flex-col overflow-hidden md:flex">
        <div className="bg-surface-muted border-app-border flex h-11 shrink-0 items-center gap-4 border-b px-4">
          {Array.from({ length: columns }, (_, i) => (
            <Skeleton key={i} className={`h-3.5 ${i === 0 ? 'w-8 flex-none' : 'flex-1'}`} />
          ))}
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className="border-app-border flex h-14 shrink-0 items-center gap-4 border-b px-4"
          >
            {Array.from({ length: columns }, (_, col) => (
              <Skeleton
                key={col}
                className={`h-3.5 ${col === 0 ? 'w-8 flex-none' : (row + col) % 3 === 0 ? 'flex-[0.6]' : 'flex-1'}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 p-2.5 md:hidden">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={`${CARD} space-y-2 p-3`}>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        ))}
      </div>
      <div className="border-app-border mt-auto flex shrink-0 items-center justify-between gap-3 border-t px-4 py-2.5">
        <div className="flex gap-2">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-16 rounded-lg" />
        </div>
        <Skeleton className="h-3.5 w-32" />
      </div>
    </div>
  )
}

/** Thẻ nội dung: tiêu đề + các dòng nhãn/giá trị (dùng cho thông tin, form, danh sách ngắn). */
export function SkeletonPanel({
  lines = 5,
  title = true,
  className = '',
  form = false,
}: {
  lines?: number
  title?: boolean
  className?: string
  /** Mỗi dòng là nhãn + ô nhập (form) thay vì nhãn + giá trị. */
  form?: boolean
}) {
  return (
    <div className={`${CARD} flex min-w-0 flex-col overflow-hidden ${className}`}>
      {title && (
        <div className="border-app-border flex min-h-12 shrink-0 items-center justify-between gap-2 border-b px-4 py-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      )}
      <div className={`flex flex-col p-4 ${form ? 'gap-4' : 'gap-3'}`}>
        {Array.from({ length: lines }, (_, i) =>
          form ? (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-3.5 w-28 shrink-0" />
              <Skeleton className={`h-3.5 ${i % 3 === 2 ? 'w-1/2' : 'flex-1'}`} />
            </div>
          ),
        )}
      </div>
    </div>
  )
}

/** Danh sách mục (thông báo, tin nhắn): ô tròn/ô vuông bên trái + 2 dòng chữ. */
export function SkeletonList({
  items = 6,
  className = '',
}: {
  items?: number
  className?: string
}) {
  return (
    <div className={`${CARD} flex min-w-0 flex-col overflow-hidden ${className}`}>
      {Array.from({ length: items }, (_, i) => (
        <div key={i} className="border-app-border flex items-start gap-3 border-b px-4 py-3.5">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className={`h-4 ${i % 2 ? 'w-1/2' : 'w-2/3'}`} />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}
