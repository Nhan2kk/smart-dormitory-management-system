import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { SystemNotification } from './notification.type'
import type { Student, StudentInput } from './student.type'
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
  children?: SidebarNavigationItem[]
}
export type SidebarProps = {
  items: SidebarNavigationItem[]
  reportItem?: SidebarNavigationItem
  mobileOpen: boolean
  collapsed: boolean
  onMobileClose: () => void
  onToggleCollapse: () => void
}
export type NotificationCenterProps = {
  notifications: SystemNotification[]
  unreadCount: number
  onSelect: (notification: SystemNotification) => void
  onMarkAllAsRead: () => void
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
export type StudentTableProps = {
  students: Student[]
  isLoading: boolean
  onView: (student: Student) => void
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
}
export type StudentFormProps = {
  student?: Student | null
  onSubmit: (input: StudentInput) => Promise<void>
  onCancel: () => void
}
export type PaginationProps = {
  currentPage: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
}
