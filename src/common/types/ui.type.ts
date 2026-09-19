import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { SystemNotification } from './notification.type'

import type { DashboardTone, UtilityUsageData } from './dashboard.type'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'danger'
}
export type SidebarNavigationItem = {
  id: string
  labelKey: string
  path: string
  icon: LucideIcon
  end?: boolean
  permission?: string
  anyPermissions?: string[]
  children?: SidebarNavigationItem[]
}
export type SidebarProps = {
  items: SidebarNavigationItem[]
  mobileOpen: boolean
  collapsed: boolean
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
export type StatCardProps = {
  label: string
  value: number | string
  description: string
  icon: LucideIcon
  tone?: DashboardTone
  badge?: string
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
