import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export type StatCardTone = 'primary' | 'blue' | 'green' | 'orange' | 'red' | 'violet' | 'neutral'

export type StatCardTrend = {
  /** Phần trăm thay đổi; dấu quyết định mũi tên lên/xuống. */
  value: number
  /** Ví dụ "so với tháng trước". */
  label?: ReactNode
  /** false khi tăng là xấu (ví dụ nợ quá hạn tăng) để đảo màu xanh/đỏ. */
  positiveIsGood?: boolean
}

export type StatCardNote = {
  text: ReactNode
  icon?: LucideIcon
  /** Mặc định theo màu của thẻ. */
  tone?: StatCardTone
}

export type StatCardMeta = { label: ReactNode; value: ReactNode }

export type StatCardProps = {
  label: ReactNode
  value: ReactNode
  icon: LucideIcon
  tone?: StatCardTone
  /** Đơn vị nhỏ cạnh giá trị (kWh, %, người...). */
  unit?: ReactNode
  /** Thông tin phụ dạng pill: xu hướng tăng/giảm... */
  trend?: StatCardTrend
  /** ...hoặc icon + chữ tự do. */
  note?: StatCardNote
  /** Tối đa 2 cặp "nhãn: giá trị" (ví dụ Nam 120 · Nữ 90). */
  meta?: StatCardMeta[]
  size?: 'md' | 'sm'
  loading?: boolean
  /** Có thì thẻ thành nút bấm (ví dụ lọc nhanh). */
  onClick?: () => void
  /** Đánh dấu thẻ đang được chọn làm bộ lọc. */
  active?: boolean
  decoration?: boolean
  className?: string
}
