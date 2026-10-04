import type { LucideIcon } from 'lucide-react'

export type RowAction = {
  key: string
  label: string
  icon?: LucideIcon
  onClick: () => void
  /** `danger`: chữ đỏ, luôn xếp cuối menu và tách bằng đường kẻ. */
  tone?: 'default' | 'danger'
  disabled?: boolean
  /** Hiện khi rê chuột vào thao tác bị khóa. */
  disabledReason?: string
  /** Ẩn hẳn theo trạng thái của dòng. */
  hidden?: boolean
  /** Chỉ hiện khi người dùng có quyền này. */
  permission?: string
  dividerBefore?: boolean
}
