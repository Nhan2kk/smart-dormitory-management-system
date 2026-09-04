import type { RoomTransferHistoryItem } from './room-transfer-request.type'

export type SupportMaintenanceStatus = 'pending' | 'approved' | 'rejected'
export type SupportMaintenancePriority = 'high' | 'medium' | 'low'
export type SupportMaintenanceIssueType =
  'electrical' | 'plumbing' | 'internet' | 'doorLock' | 'appliance' | 'other'

export type SupportMaintenanceRequest = {
  id: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  titleKey: string
  descriptionKey: string
  issueType: SupportMaintenanceIssueType
  priority: SupportMaintenancePriority
  status: SupportMaintenanceStatus
  building: string
  room: string
  submittedAt: string
  attachmentNames: string[]
  history: RoomTransferHistoryItem[]
}
