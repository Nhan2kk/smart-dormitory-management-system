import type { AdminNotificationTemplate } from '../common/types/notification.type'

export const MOCK_NOTIFICATION_TEMPLATES: AdminNotificationTemplate[] = [
  {
    id: 'template-room-fee',
    titleKey: 'adminNotifications.templates.roomFee.title',
    descriptionKey: 'adminNotifications.templates.roomFee.description',
    usageCount: 12,
    tone: 'primary',
  },
  {
    id: 'template-maintenance',
    titleKey: 'adminNotifications.templates.maintenance.title',
    descriptionKey: 'adminNotifications.templates.maintenance.description',
    usageCount: 9,
    tone: 'warning',
  },
  {
    id: 'template-contract',
    titleKey: 'adminNotifications.templates.contract.title',
    descriptionKey: 'adminNotifications.templates.contract.description',
    usageCount: 8,
    tone: 'accent',
  },
  {
    id: 'template-general',
    titleKey: 'adminNotifications.templates.general.title',
    descriptionKey: 'adminNotifications.templates.general.description',
    usageCount: 6,
    tone: 'success',
  },
]
