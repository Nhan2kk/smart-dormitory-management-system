export type ChatStatus = 'OPEN' | 'CLOSED'
export type ChatAttachment = {
  id: string
  url: string
  publicId: string
  fileName: string
  contentType: string
  size: number
}
export type ChatMessage = {
  id: string
  conversationId: string
  senderId: string
  senderRole: 'STUDENT' | 'STAFF'
  senderName: string
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM' | 'NOTE'
  linkedRequestId: string | null
  content: string
  attachments: ChatAttachment[]
  clientMessageId: string
  createdAt: string
  delivery?: 'sending' | 'failed'
  /** Ảnh đại diện hiện tại của người gửi; null = hiện chữ cái đầu. */
  senderAvatarUrl?: string | null
}
export type ChatConversation = {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  buildingId: string | null
  buildingName: string | null
  roomCode: string | null
  assignedEmployeeId: string | null
  assignedEmployeeName: string | null
  status: ChatStatus
  lastMessagePreview: string
  lastMessageAt: string | null
  lastSenderRole: 'STUDENT' | 'STAFF' | null
  unreadByStudent: number
  unreadByStaff: number
  studentLastReadAt: string | null
  studentAvatarUrl?: string | null
  assignedEmployeeAvatarUrl?: string | null
  staffLastReadAt: string | null
  waitingSince: string | null
  lastStudentMessageAt: string | null
  lastStaffMessageAt: string | null
  firstResponseAt: string | null
  rating: number | null
  ratingComment: string | null
  closedAt: string | null
  closeReason: 'RESOLVED' | 'AUTO_INACTIVE' | null
  createdAt: string
}
export type ChatMessagePage = { items: ChatMessage[]; hasMore: boolean }
export type ChatSend = {
  conversationId?: string
  clientMessageId: string
  content: string
  attachmentIds: string[]
  confirmOtherAssignee?: boolean
}
export type ChatEvent = {
  event: 'MESSAGE_CREATED' | 'CONVERSATION_UPDATED' | 'CONVERSATION_READ'
  conversationId: string
  conversation: ChatConversation
  message: ChatMessage | null
}
export type ChatInboxFilter = {
  keyword?: string
  buildingId?: string
  noRoomOnly?: boolean
  myBuildingsOnly?: boolean
  status?: ChatStatus
  scope?: 'ALL' | 'MINE' | 'UNASSIGNED'
  unreadOnly?: boolean
  page: number
  size: number
}
export type ChatPage = {
  content: ChatConversation[]
  page: number
  totalElements: number
  totalPages: number
  last: boolean
}
export type ChatContextItem = { id: string; title: string; status: string }
export type ChatStudentContext = {
  studentCode: string
  studentName: string
  phone: string | null
  roomCode: string | null
  buildingName: string | null
  registration: ChatContextItem | null
  outstandingAmount: number | null
  maintenanceRequests: ChatContextItem[] | null
}
export type ChatWorkingHour = { dayOfWeek: number; start: string; end: string }
export type ChatSettings = {
  workingHours: ChatWorkingHour[]
  timezone: string
  greeting: string
  offHoursMessage: string
  emergencyHotline: string
  emergencyNote: string
  slowResponseMinutes: number
  autoCloseHours: number
}
export type ChatInfo = Pick<
  ChatSettings,
  'greeting' | 'emergencyHotline' | 'emergencyNote' | 'timezone' | 'workingHours'
> & { isWorkingHours: boolean; nextOpenAt: string }
export type ChatQuickReply = {
  id?: string
  title: string
  shortcut: string
  content: string
  active: boolean
  sortOrder: number
}
export type ChatEmployee = { id: string; name: string }
export type ChatStats = {
  conversations: number
  closed: number
  waiting: number
  firstResponseMinutes: number | null
  resolutionMinutes: number | null
  averageRating: number | null
  ratingCount: number
}
export type ChatThreadState = {
  conversation: ChatConversation | null
  messages: ChatMessage[]
  loading: boolean
  hasMore: boolean
}
