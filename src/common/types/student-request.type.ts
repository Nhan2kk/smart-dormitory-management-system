export type StudentRequestKind = 'roomTransfer' | 'roomCheckout' | 'supportMaintenance'
export type StudentRequestStatus = 'pending' | 'approved' | 'rejected'

export type StudentRequest = {
  id: string
  kind: StudentRequestKind
  summaryKey: string
  submittedAt: string
  status: StudentRequestStatus
}

export type StudentRequestDraft = {
  kind: StudentRequestKind
  desiredBuilding: string
  desiredRoom: string
  desiredBed: string
  checkoutDate: string
  issueType: string
  issueLocation: string
  priority: 'low' | 'medium' | 'high'
  description: string
}
