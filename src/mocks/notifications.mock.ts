import { ROUTE_PATHS } from '../app/router/route.constants'
import type { SystemNotification } from '../common/types'

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
const daysAgo = (days: number, hour: number, minute: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

export const MOCK_NOTIFICATIONS: SystemNotification[] = [
  {
    id: 'notification-001',
    titleKey: 'notifications.items.newStudent.title',
    contentKey: 'notifications.items.newStudent.content',
    sentAt: minutesAgo(12),
    isRead: false,
    kind: 'info',
    targetPath: ROUTE_PATHS.students,
  },
  {
    id: 'notification-002',
    titleKey: 'notifications.items.payment.title',
    contentKey: 'notifications.items.payment.content',
    sentAt: minutesAgo(59),
    isRead: false,
    kind: 'warning',
    targetPath: ROUTE_PATHS.payments,
  },
  {
    id: 'notification-003',
    titleKey: 'notifications.items.waterLeak.title',
    contentKey: 'notifications.items.waterLeak.content',
    sentAt: minutesAgo(125),
    isRead: false,
    kind: 'danger',
    targetPath: ROUTE_PATHS.aiAlerts,
  },
  {
    id: 'notification-004',
    titleKey: 'notifications.items.assignment.title',
    contentKey: 'notifications.items.assignment.content',
    sentAt: daysAgo(1, 16, 30),
    isRead: true,
    kind: 'success',
    targetPath: ROUTE_PATHS.rooms,
  },
  {
    id: 'notification-005',
    titleKey: 'notifications.items.maintenance.title',
    contentKey: 'notifications.items.maintenance.content',
    sentAt: daysAgo(2, 8, 0),
    isRead: true,
    kind: 'system',
  },
]
