export type RoomUtilityAccount = {
  roomId: string
  roomCode: string
  representativeId: string | null
  representativeName: string
  proposedRepresentativeId: string | null
  members: { id: string; name: string }[]
  lastClosedAt: string | null
  debtConfirmedAt: string | null
  debtResolution: string | null
}
export type RoomUtilityBill = {
  id: string
  roomId: string
  roomCode: string
  periodFrom: string
  periodTo: string
  dueAt: string
  representativeId: string | null
  representativeName: string
  electricityKwh: number
  waterM3: number
  amount: number
  finalSettlement: boolean
  status: 'PENDING' | 'PAID' | 'OVERDUE'
  paidAt: string | null
  canPay: boolean
  pricingSnapshot: string
  /** 0 chưa cảnh báo, 1 sắp tới hạn, 2 quá hạn, 3 đề nghị kỷ luật. */
  warningLevel: 0 | 1 | 2 | 3
  overdueDays: number
  level1WarnedAt: string | null
  level2WarnedAt: string | null
  violationRecordedAt: string | null
  violationTarget: 'ROOM' | 'REPRESENTATIVE' | null
  level3FlaggedAt: string | null
  /** Mốc hệ thống sẽ ghi lỗi nếu phòng vẫn chưa đóng. */
  violationAt: string
  canReport: boolean
  reported: boolean
  reportCount: number
  paymentMethod: 'SEPAY' | 'CASH' | 'ZERO' | null
  paidBy: string | null
  paidByName: string
  cashReceiptNo: string | null
  cashNote: string | null
  cashProofs: { id: string; name: string; size: string; kind: string; url: string }[]
}
export type RoomUtilitySchedule = {
  id: string
  closeDay: number
  closeHour: number
  paymentDays: number
  dueHour: number
  automaticIssue: boolean
  effectiveFrom: string
  warningHours: number
  level2OverdueDays: number
  violationOverdueDays: number
  level3OverdueDays: number
  level3OverdueCount: number
}
export type RoomUtilityPreview = {
  account: RoomUtilityAccount
  from: string
  to: string
  dueAt: string
  electricityKwh: number
  waterM3: number
  amount: number
  pricingSnapshot: string
}
export type RoomUtilityHandover = {
  id: string
  previousRepresentativeId: string | null
  representativeId: string
  actorId: string
  action: string
  createdAt: string
}
export type RoomUtilityReport = {
  id: string
  billId: string
  reporterId: string
  reporterName: string
  representativeId: string
  representativeName: string
  content: string
  createdAt: string
}
export type RoomUtilityViolation = {
  id: string
  billId: string
  roomId: string
  roomCode: string
  studentId: string
  studentName: string
  studentCode: string | null
  reason: 'ROOM_UNPAID' | 'REPRESENTATIVE_COLLECTED'
  amount: number
  overdueDays: number
  createdAt: string
}
export type RoomUtilityCashPayment = {
  billId: string
  receiptNo: string
  collectedFrom?: string | null
  note?: string | null
  attachmentIds: string[]
}
