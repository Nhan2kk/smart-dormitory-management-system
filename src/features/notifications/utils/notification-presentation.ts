import { CheckCircle2, Info, ShieldAlert, TriangleAlert, Wrench, MessagesSquare } from 'lucide-react'
import type { NotificationKind, SystemNotification } from '../../../common/types'

/** Biểu tượng và lớp màu theo loại thông báo (dùng chung cho hộp thư quản lý và sinh viên). */
export const kindPresentation: Record<
  NotificationKind,
  { icon: typeof Info; iconClass: string; labelClass: string }
> = {
  info: { icon: Info, iconClass: 'soft-primary', labelClass: 'soft-primary' },
  success: { icon: CheckCircle2, iconClass: 'soft-success', labelClass: 'soft-success' },
  warning: { icon: TriangleAlert, iconClass: 'soft-warning', labelClass: 'soft-warning' },
  danger: { icon: ShieldAlert, iconClass: 'soft-danger', labelClass: 'soft-danger' },
  system: { icon: Wrench, iconClass: 'soft-secondary', labelClass: 'soft-secondary' },
  chat: { icon: MessagesSquare, iconClass: 'soft-primary', labelClass: 'soft-primary' },
}

/** Bộ lọc hộp thư: theo trạng thái đọc, mức ưu tiên hoặc nguồn gửi. */
export type InboxFilter = 'all' | 'unread' | 'important' | 'system' | 'announcement' | 'manual'

export function matchesFilter(item: SystemNotification, filter: InboxFilter) {
  if (filter === 'unread') return !item.isRead
  if (filter === 'important') return item.priority === 'IMPORTANT' || item.priority === 'URGENT'
  if (filter === 'system') return item.sourceType === 'SYSTEM'
  if (filter === 'announcement') return item.sourceType === 'ANNOUNCEMENT'
  if (filter === 'manual') return item.sourceType === 'MANUAL'
  return true
}
