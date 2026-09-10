export type StudentRequestKind = 'roomTransfer' | 'roomCheckout' | 'supportMaintenance'
export type StudentRequestStatus = 'pending' | 'approved' | 'rejected'

export type StudentRequest = {
  id: string
  kind: StudentRequestKind
  summary: string
  submittedAt: string
  status: StudentRequestStatus
}

export type StudentRequestDraft = {
  kind: StudentRequestKind
  desiredBuildingId: string
  desiredFloorId: string
  desiredRoomId: string
  desiredBedId: string
  checkoutDate: string
  issueType: string
  issueLocation: string
  priority: 'low' | 'medium' | 'high'
  title: string
  description: string
  attachmentIds: string[]
}
