import type { BillStatus } from './bill.type'

export type StudentRequestKind = 'roomTransfer' | 'roomCheckout' | 'supportMaintenance'
export type StudentRequestStatus =
  | 'pending'
  | 'inspection_scheduled'
  | 'inspected'
  | 'awaiting_settlement'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'received'
  | 'repaired'
  | 'completed'
  | 'reopened'

export type StudentRequest = {
  id: string
  kind: StudentRequestKind
  summary: string
  submittedAt: string
  status: StudentRequestStatus
  billId: string | null
  billStatus: BillStatus | null
}

export type StudentRequestDraft = {
  kind: StudentRequestKind
  desiredBuildingId: string
  desiredFloorId: string
  desiredRoomId: string
  desiredBedId: string
  priceDifferenceAcknowledged: boolean
  priceDifferenceRequired: boolean
  checkoutDate: string
  preferredInspectionDate: string
  issueType: string
  issueLocation: string
  priority: 'low' | 'medium' | 'high'
  title: string
  description: string
  attachmentIds: string[]
}
