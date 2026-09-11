import type { Bill } from './bill.type'
import type { RoomTransferAttachment, RoomTransferHistoryItem } from './room-transfer-request.type'

export type SupportMaintenanceStatus =
  'pending' | 'received' | 'repaired' | 'completed' | 'reopened' | 'rejected'
export type SupportMaintenancePriority = 'high' | 'medium' | 'low'
export type SupportMaintenanceIssueType =
  'electrical' | 'plumbing' | 'internet' | 'doorLock' | 'appliance' | 'other'
export type SupportMaintenanceIssueLocation = 'room' | 'commonArea'
export type SupportMaintenanceSource = 'student_submitted' | 'check_in'
export type CostResponsibility = 'student' | 'dormitory' | 'none'

export type StudentFeedbackHistoryItem = {
  result: 'done' | 'not_done'
  note: string | null
  attachments: RoomTransferAttachment[]
  occurredAt: string
}

export type SupportMaintenanceRequest = {
  id: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  title: string
  description: string
  issueType: SupportMaintenanceIssueType
  issueLocation: SupportMaintenanceIssueLocation
  priority: SupportMaintenancePriority
  status: SupportMaintenanceStatus
  building: string
  room: string
  submittedAt: string
  attachments: RoomTransferAttachment[]
  processedNote: string | null
  processedBy: string | null
  processedAt: string | null
  source: SupportMaintenanceSource
  originCheckInAssetId: string | null
  receivedAt: string | null
  repairedAt: string | null
  costAmount: number | null
  costResponsibility: CostResponsibility | null
  billId: string | null
  bill: Bill | null
  completedAt: string | null
  completedBy: string | null
  studentFeedbackAt: string | null
  studentFeedbackNote: string | null
  studentFeedbackAttachments: RoomTransferAttachment[]
  studentFeedbackHistory: StudentFeedbackHistoryItem[]
  reopenCount: number
  history: RoomTransferHistoryItem[]
}
