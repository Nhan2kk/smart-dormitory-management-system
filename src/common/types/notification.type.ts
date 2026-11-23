export type NotificationKind = 'info' | 'success' | 'warning' | 'danger' | 'system' | 'chat'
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
  /** Notify mới nhất nhận qua WebSocket — trang nghiệp vụ dùng để tự tải lại (xem useNotifyRefresh). */
  lastIncoming: SystemNotification | null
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

/** Chu kỳ lặp lại của thông báo chung. */
export type AnnouncementRecurrence = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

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
  recurrence: AnnouncementRecurrence
  recurrenceEndsAt: string | null
  /** Lần gửi lặp tiếp theo; null khi không lặp hoặc đã dừng. */
  nextRunAt: string | null
  recurrenceRunCount: number
  /** Thông báo gốc đã sinh ra bản gửi lặp này. */
  recurrenceParentId: string | null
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
  recurrence: AnnouncementRecurrence
  recurrenceEndsAt: string | null
}

export type DirectNotifyInput = Omit<
  AnnouncementInput,
  'type' | 'attachments' | 'scheduledAt' | 'expiresAt' | 'recurrence' | 'recurrenceEndsAt'
>

export type AdminNotificationTemplate = {
  id: string
  titleKey: string
  descriptionKey: string
  usageCount: number
  tone: 'primary' | 'success' | 'warning' | 'accent'
}

/** Nhóm tài khoản khi chọn người nhận cụ thể. */
export type NotificationRecipientGroup = 'STUDENTS' | 'STAFF'

/** Một lựa chọn trong bộ chọn người nhận (người dùng, tòa, tầng, phòng). */
export type NotificationTargetOption = {
  id: string
  label: string
  detail: string | null
  /** Số sinh viên đang ở (tòa / tầng / phòng); null với người dùng. */
  residentCount: number | null
}

/** Số người sẽ nhận với phạm vi đã chọn. */
export type AudiencePreview = {
  recipientCount: number
  studentCount: number
  staffCount: number
}

/** Một người nhận của thông báo chung (mã: mã sinh viên hoặc tên đăng nhập nhân viên). */
export type AnnouncementRecipient = {
  userId: string
  code: string
  fullName: string | null
  role: 'ADMIN' | 'EMPLOYEE' | 'STUDENT' | null
  /** false: thông báo chưa gửi, đây là người sẽ nhận theo phạm vi đã chọn. */
  delivered: boolean
  readAt: string | null
  acknowledgedAt: string | null
}
