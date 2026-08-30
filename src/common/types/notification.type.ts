export type NotificationKind = 'info' | 'success' | 'warning' | 'danger' | 'system'
export type SystemNotification = {
  id: string
  titleKey: string
  contentKey: string
  sentAt: string
  isRead: boolean
  kind: NotificationKind
  targetPath?: string
}
export type CreateNotificationInput = Omit<SystemNotification, 'id' | 'sentAt' | 'isRead'> &
  Partial<Pick<SystemNotification, 'id' | 'sentAt' | 'isRead'>>
export type NotificationStore = {
  notifications: SystemNotification[]
  unreadCount: number
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  pushNotification: (notification: CreateNotificationInput) => void
}

export type AdminNotificationStatus = 'sent' | 'scheduled' | 'draft'
export type AdminNotificationAudience = 'allStudents' | 'buildingA' | 'studentGroup' | 'allStaff'

export type AdminNotificationRecord = {
  id: string
  titleKey: string
  summaryKey: string
  audience: AdminNotificationAudience
  recipientCount: number
  sendAt: string | null
  sender: string
  senderRole: 'admin' | 'staff'
  status: AdminNotificationStatus
}

export type AdminNotificationTemplate = {
  id: string
  titleKey: string
  descriptionKey: string
  usageCount: number
  tone: 'primary' | 'success' | 'warning' | 'accent'
}
