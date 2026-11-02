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

/** Mã lý do phòng chốt được hay chưa (backend: RoomClosingIssue). */
export type RoomUtilityClosingIssue =
  | 'ROOM_UTILITY_READY'
  | 'ROOM_UTILITY_NO_MEMBERS'
  | 'ROOM_UTILITY_NOT_CHECKED_IN'
  | 'ROOM_UTILITY_NO_START'
  | 'ROOM_UTILITY_NO_REPRESENTATIVE'
  | 'ROOM_UTILITY_NO_SCHEDULE'
  | 'ROOM_UTILITY_AUTO_ISSUE_OFF'
  | 'ROOM_UTILITY_MISSING_TARIFF'
  | 'ROOM_UTILITY_MISSING_ELECTRICITY_TARIFF'
  | 'ROOM_UTILITY_MISSING_WATER_TARIFF'
  | 'ROOM_UTILITY_MISSING_READINGS'

/** Trạng thái chốt của một phòng (màn BQL). */
export type RoomUtilityClosingStatus = {
  roomId: string
  roomCode: string
  memberCount: number
  checkedInCount: number
  representativeId: string | null
  representativeName: string
  /** Mốc đầu kỳ đang chạy (null nếu chưa có). */
  lastClosedAt: string | null
  /** Gợi ý mốc đầu kỳ = giờ nhận phòng sớm nhất, chỉ có khi phòng chưa có mốc. */
  suggestedStart: string | null
  /** Kỳ chốt kế tiếp tính từ mốc đầu kỳ. */
  nextCutoff: string | null
  issue: RoomUtilityClosingIssue
  /** Câu mô tả từ backend (tiếng Việt, có ngày cụ thể khi thiếu giá). */
  message: string
}

/** Giai đoạn xử lý của hóa đơn; chỉ tiến lên theo thứ tự khai báo. */
export const ROOM_UTILITY_STAGES = [
  'IN_TERM',
  'DUE_SOON',
  'OVERDUE_IN_GRACE',
  'GRACE_FINAL_WARNING',
  'VIOLATION_PENDING_REVIEW',
  'VIOLATION_RECORDED',
  'DISCIPLINE_PROPOSED',
  'PAID',
] as const
export type RoomUtilityBillStage = (typeof ROOM_UTILITY_STAGES)[number]

/** Trạng thái dịch vụ điện nước của phòng (BQL thao tác ngoài thực tế rồi xác nhận). */
export const ROOM_SERVICE_STATES = [
  'NORMAL',
  'SUSPENSION_PROPOSED',
  'SUSPENDED',
  'RESTORE_REQUIRED',
] as const
export type RoomServiceState = (typeof ROOM_SERVICE_STATES)[number]

export type BillMilestoneKey = 'DUE_SOON' | 'DUE' | 'FINAL_WARNING' | 'GRACE_END' | 'DISCIPLINE'
export type RoomUtilityMilestone = { key: BillMilestoneKey; at: string; reached: boolean }
export type ViolationReason = 'ROOM_UNPAID' | 'REPRESENTATIVE_COLLECTED' | 'MEMBER_NOT_CONTRIBUTED'
export type ViolationStatus = 'ACTIVE' | 'REVOKED'
export type ViolationTarget = 'ROOM' | 'REPORTED_MEMBERS'
export type UtilityReportType = 'REPRESENTATIVE_COLLECTED' | 'MEMBER_NOT_CONTRIBUTED'
export type UtilityReportStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'
export type DisciplineReason = 'OVERDUE_TOO_LONG' | 'REPEATED_VIOLATIONS'
export type DisciplineStatus = 'OPEN' | 'HANDLED'

export type RoomUtilityReport = {
  id: string
  billId: string
  roomId: string
  roomCode: string
  type: UtilityReportType
  status: UtilityReportStatus
  /** Null khi người xem là người bị báo (giấu tên người báo). */
  reporterId: string | null
  reporterName: string | null
  accusedStudentId: string
  accusedName: string
  content: string
  createdAt: string
  reviewedAt: string | null
  reviewedByName: string | null
  reviewNote: string | null
  /** Hạn cuối gửi/xét trước khi ghi lỗi (= hết ân hạn). */
  reportDeadline: string | null
  mine: boolean
  aboutMe: boolean
}

export type RoomUtilityBill = {
  id: string
  roomId: string
  roomCode: string
  periodFrom: string
  periodTo: string
  issuedAt: string
  dueAt: string
  representativeId: string | null
  representativeName: string
  electricityKwh: number
  waterM3: number
  amount: number
  status: 'PENDING' | 'PAID' | 'OVERDUE'
  paidAt: string | null
  pricingSnapshot: string
  finalSettlement: boolean
  stage: RoomUtilityBillStage
  milestones: RoomUtilityMilestone[]
  /** Mốc sắp tới gần nhất (null nếu đã đóng hoặc đã qua mọi mốc). */
  nextMilestone: RoomUtilityMilestone | null
  overdueDays: number
  memberCount: number
  /** Số tiền mỗi người, chỉ để tham khảo khi góp cho trưởng phòng. */
  sharePerMember: number
  payableBy: 'REPRESENTATIVE_ONLY' | 'ALL_MEMBERS'
  canPay: boolean
  canReport: boolean
  reportDeadline: string | null
  reportableMembers: { id: string; name: string }[]
  myReport: RoomUtilityReport | null
  reportedAgainstMe: boolean
  reportCount: number
  pendingReportCount: number
  violationTarget: ViolationTarget | null
  violationRecordedAt: string | null
  violationReviewHeldAt: string | null
  violatedStudents: {
    id: string
    name: string
    reason: ViolationReason
    status: ViolationStatus
  }[]
  /** Cấu hình của kỳ có đề nghị tạm ngưng điện nước khi hết ân hạn hay không. */
  suspensionEnabled: boolean
  serviceState: RoomServiceState
  suspensionProposedAt: string | null
  serviceSuspendedAt: string | null
  restoreRequestedAt: string | null
  serviceRestoredAt: string | null
  serviceNote: string | null
  disciplineProposedAt: string | null
  paymentMethod: 'SEPAY' | 'CASH' | 'ZERO' | null
  paidBy: string | null
  paidByName: string | null
  cashReceiptNo: string | null
  cashNote: string | null
  cashProofs: { id: string; name: string; size: string; kind: string; url: string }[]
}

/** Các trường cấu hình lịch chốt và mốc xử lý gửi lên khi lưu hoặc xem trước. */
export type RoomUtilityScheduleInput = {
  closeDay: number
  closeHour: number
  /** Hạn đóng = ngày chốt + số ngày này (1–28, luôn trước lần chốt kế tiếp). */
  paymentDays: number
  dueHour: number
  dueMinute: number
  dueSoonWarningHours: number
  dailyReminderHour: number
  gracePeriodDays: number
  finalWarningHoursBeforeGraceEnd: number
  suspensionEnabled: boolean
  disciplineOverdueDays: number
  disciplineViolationCount: number
  disciplineWindowMonths: number
  automaticIssue: boolean
  effectiveFrom: string | null
}

export type RoomUtilitySchedule = Omit<RoomUtilityScheduleInput, 'effectiveFrom'> & {
  id: string
  effectiveFrom: string
  /** Chỉ có ở phiên bản cũ đặt hạn theo ngày cố định trong tháng; null = hạn = ngày chốt + paymentDays. */
  dueDayOfMonth: number | null
  createdAt: string | null
}

/** Các mốc của một tháng mẫu theo cấu hình. */
export type RoomUtilitySchedulePreview = {
  month: string
  closeAt: string
  dueSoonAt: string
  dueAt: string
  firstDailyReminderAt: string
  finalWarningAt: string
  graceEndsAt: string
  disciplineAt: string
  paymentDays: number
}

/** Quy định đang áp dụng và mốc ví dụ của kỳ hiện tại (cho sinh viên). */
export type RoomUtilityPolicy = {
  schedule: RoomUtilitySchedule | null
  example: RoomUtilitySchedulePreview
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
export type RoomUtilityViolation = {
  id: string
  billId: string
  roomId: string
  roomCode: string
  studentId: string
  studentName: string
  studentCode: string | null
  reason: ViolationReason
  status: ViolationStatus
  amount: number
  overdueDays: number
  createdAt: string
  revokedAt: string | null
  revokedByName: string | null
  revokeReason: string | null
}
export type RoomUtilityDiscipline = {
  id: string
  billId: string
  roomId: string
  roomCode: string
  /** Null nếu đề nghị theo phòng. */
  studentId: string | null
  studentName: string | null
  studentCode: string | null
  reason: DisciplineReason
  violationCount: number | null
  status: DisciplineStatus
  createdAt: string
  handledAt: string | null
  handledByName: string | null
  handledNote: string | null
}
export type RoomUtilityCashPayment = {
  billId: string
  receiptNo: string
  collectedFrom?: string | null
  note?: string | null
  attachmentIds: string[]
}
export type RoomUtilityBillSearch = {
  roomId?: string
  debtOnly?: boolean
  stages?: RoomUtilityBillStage[]
  serviceStates?: RoomServiceState[]
  pendingReportsOnly?: boolean
}

export type RoomUtilityManagementFilters = {
  roomId: string
  stage: RoomUtilityBillStage | ''
  debtOnly: boolean
}

/** Sự kiện `/user/queue/room-utility-payments`: hóa đơn điện nước phòng vừa được thanh toán. */
export interface RoomUtilityPaymentEvent {
  billId: string
  roomId: string
  billStatus: string
  paymentMethod: string | null
  paidAt: string
  amount: number
}
