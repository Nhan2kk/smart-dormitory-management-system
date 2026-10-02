export type NotificationKind = 'info' | 'success' | 'warning' | 'danger' | 'system'
export type NotificationPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT'
export type NotifySourceType = 'ANNOUNCEMENT' | 'MANUAL' | 'SYSTEM'
export type NotificationAudienceType =
  'ALL_STUDENTS' | 'ALL_STAFF' | 'USERS' | 'BUILDINGS' | 'FLOORS' | 'ROOMS'
export type AnnouncementStatus =
  'DRAFT' | 'SCHEDULED' | 'PUBLISHING' | 'FAILED' | 'PUBLISHED' | 'EXPIRED' | 'CANCELLED'

export type SystemNotification = {
  id: string
  title: string
  content: string
  sentAt: string
  isRead: boolean
  kind: NotificationKind
  priority: NotificationPriority
  sourceType: NotifySourceType
  sourceId: string
  createdById: string | null
  createdByName: string | null
  requiresAcknowledgement: boolean
  acknowledgedAt: string | null
  targetPath?: string
}

export type NotifyApiResponse = {
  id: string
  title: string
  content: string
  kind: Uppercase<NotificationKind>
  priority: NotificationPriority
  sourceType: NotifySourceType
  sourceId: string
  createdById: string | null
  createdByName: string | null
  targetPath: string | null
  requiresAcknowledgement: boolean
  readAt: string | null
  acknowledgedAt: string | null
  createdAt: string
}

export type NotificationStore = {
  notifications: SystemNotification[]
  unreadCount: number
  loading: boolean
  socketConnected: boolean
  error: string | null
  reload: () => Promise<void>
  hasMore: boolean
  loadMore: () => Promise<void>
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  acknowledge: (id: string) => Promise<void>
}

export type NotificationAudience = {
  type: NotificationAudienceType
  targetIds: string[]
}

export type Announcement = {
  id: string
  code: string
  title: string
  content: string
  type: string
  kind: Uppercase<NotificationKind>
  priority: NotificationPriority
  status: AnnouncementStatus
  audience: NotificationAudience
  recipientCount: number
  requiresAcknowledgement: boolean
  targetPath: string | null
  scheduledAt: string | null
  publishedAt: string | null
  expiresAt: string | null
  createdById: string
  createdByName: string
  createdByRole: string
  createdAt: string
  updatedAt: string
}

export type AnnouncementInput = {
  title: string
  content: string
  type: string
  kind: Uppercase<NotificationKind>
  priority: NotificationPriority
  audience: NotificationAudience
  requiresAcknowledgement: boolean
  attachments: Array<{
    name: string
    url: string
    contentType?: string
    size?: number
  }>
  targetPath: string | null
  scheduledAt: string | null
  expiresAt: string | null
}

export type DirectNotifyInput = Omit<
  AnnouncementInput,
  'type' | 'attachments' | 'scheduledAt' | 'expiresAt'
>

export type AdminNotificationTemplate = {
  id: string
  titleKey: string
  descriptionKey: string
  usageCount: number
  tone: 'primary' | 'success' | 'warning' | 'accent'
}
