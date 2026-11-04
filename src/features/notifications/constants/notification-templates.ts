import type { NotificationKind, NotificationPriority } from '../../../common/types'

/** Mẫu soạn nhanh: điền sẵn tiêu đề, nội dung, loại, kiểu hiển thị và mức ưu tiên. */
export type NotificationTemplate = {
  id: string
  titleKey: string
  bodyKey: string
  type: string
  kind: Exclude<Uppercase<NotificationKind>, 'CHAT'>
  priority: NotificationPriority
}

export const NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'room-fee',
    titleKey: 'adminNotifications.templates.roomFee.title',
    bodyKey: 'adminNotifications.compose.templateBodies.roomFee',
    type: 'PAYMENT',
    kind: 'WARNING',
    priority: 'IMPORTANT',
  },
  {
    id: 'maintenance',
    titleKey: 'adminNotifications.templates.maintenance.title',
    bodyKey: 'adminNotifications.compose.templateBodies.maintenance',
    type: 'MAINTENANCE',
    kind: 'INFO',
    priority: 'IMPORTANT',
  },
  {
    id: 'contract',
    titleKey: 'adminNotifications.templates.contract.title',
    bodyKey: 'adminNotifications.compose.templateBodies.contract',
    type: 'CONTRACT',
    kind: 'INFO',
    priority: 'NORMAL',
  },
  {
    id: 'general',
    titleKey: 'adminNotifications.templates.general.title',
    bodyKey: 'adminNotifications.compose.templateBodies.general',
    type: 'GENERAL',
    kind: 'INFO',
    priority: 'NORMAL',
  },
]

/** Loại nghiệp vụ (lưu ở trường ``type`` của thông báo chung, dùng để lọc/thống kê). */
export const NOTIFICATION_TYPES = [
  'GENERAL',
  'PAYMENT',
  'MAINTENANCE',
  'CONTRACT',
  'REGULATION',
  'EVENT',
] as const
