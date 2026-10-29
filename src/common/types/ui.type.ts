import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { SystemNotification } from './notification.type'
import type { SidebarPosition } from './app.type'

import type { UtilityUsageData } from './dashboard.type'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  /** `sidebar`: nền cùng màu sidebar người dùng chọn. */
  variant?: 'primary' | 'secondary' | 'danger' | 'sidebar'
}
export type SidebarNavigationItem = {
  id: string
  labelKey: string
  path: string
  icon: LucideIcon
  end?: boolean
  permission?: string
  anyPermissions?: string[]
  allowedRoles?: string[]
  children?: SidebarNavigationItem[]
}
export type SidebarProps = {
  items: SidebarNavigationItem[]
  mobileOpen: boolean
  collapsed: boolean
  /** Vị trí trên màn rộng; màn nhỏ luôn là ngăn kéo (trái, hoặc phải nếu chọn bên phải). */
  position: SidebarPosition
  onMobileClose: () => void
  onToggleCollapse: () => void
  onChangePasswordRequest: () => void
  onLogoutRequest: () => void
}
export type ConfirmDialogTone = 'info' | 'warning' | 'danger'
export type ConfirmDialogProps = {
  open: boolean
  tone?: ConfirmDialogTone
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  loading?: boolean
}
export type NotificationCenterProps = {
  notifications: SystemNotification[]
  unreadCount: number
  onSelect: (notification: SystemNotification) => void
  onMarkAllAsRead: () => void
  onAcknowledge: (id: string) => void
  loading?: boolean
  socketConnected?: boolean
  error?: string | null
}
export type UtilityUsageChartProps = {
  data: UtilityUsageData
}

export type PaginationProps = {
  currentPage: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  pageSizeOptions?: readonly number[]
}
