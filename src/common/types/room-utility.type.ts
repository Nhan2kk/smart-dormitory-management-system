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

/** Trạng thái hóa đơn: chưa thanh toán, quá hạn, đã thanh toán, thanh toán quá hạn. */
export const ROOM_UTILITY_STAGES = ['UNPAID', 'OVERDUE', 'PAID', 'PAID_LATE'] as const
export type RoomUtilityBillStage = (typeof ROOM_UTILITY_STAGES)[number]

/** Mốc của hóa đơn: nhắc trước hạn, hạn thanh toán, hết hạn đóng trễ. */
export type BillMilestoneKey = 'DUE_SOON' | 'DUE' | 'LATE_END'
export type RoomUtilityMilestone = { key: BillMilestoneKey; at: string; reached: boolean }
export type UtilityReportType = 'REPRESENTATIVE_COLLECTED' | 'MEMBER_NOT_CONTRIBUTED'
export type UtilityReportStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'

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
  mine: boolean
  aboutMe: boolean
}

/** Tiền một bậc giá trong hóa đơn. */
export type RoomUtilityChargeLine = {
  from: number | null
  to: number | null
  quantity: number | null
  unitPrice: number | null
  amount: number | null
}

/** Tiền của một loại (điện hoặc nước) trong hóa đơn. */
export type RoomUtilityCharge = {
  commodity: 'ELECTRICITY' | 'WATER'
  unit: string
  consumption: number | null
  amount: number
  lines: RoomUtilityChargeLine[]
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
  /** Tiền điện, tiền nước; tổng bằng amount. Rỗng với hóa đơn quyết toán 0 ₫. */
  charges: RoomUtilityCharge[]
  status: 'PENDING' | 'PAID' | 'OVERDUE'
  paidAt: string | null
  pricingSnapshot: string
  finalSettlement: boolean
  stage: RoomUtilityBillStage
  milestones: RoomUtilityMilestone[]
  /** Mốc sắp tới gần nhất (null nếu đã đóng hoặc đã qua mọi mốc). */
  nextMilestone: RoomUtilityMilestone | null
  /** Hết thời gian được đóng trễ; chưa đóng sau mốc này là quá hạn. */
  lateUntil: string
  /** Số ngày đã qua ngày thanh toán (0 nếu chưa qua hoặc đã đóng). */
  overdueDays: number
  memberCount: number
  /** Số tiền mỗi người, chỉ để tham khảo khi góp cho trưởng phòng. */
  sharePerMember: number
  canPay: boolean
  canReport: boolean
  reportableMembers: { id: string; name: string }[]
  myReport: RoomUtilityReport | null
  reportedAgainstMe: boolean
  reportCount: number
  pendingReportCount: number
  paymentMethod: 'SEPAY' | 'CASH' | 'ZERO' | null
  paidBy: string | null
  paidByName: string | null
  cashReceiptNo: string | null
  cashNote: string | null
  cashProofs: { id: string; name: string; size: string; kind: string; url: string }[]
}

/** Cấu hình lịch chốt và thanh toán gửi lên khi lưu hoặc xem trước. */
export type RoomUtilityScheduleInput = {
  /** Ngày chốt chỉ số (1–28), lúc 00:00. */
  closeDay: number
  /** Ngày thanh toán (1–28), lúc 23:59; không sau ngày chốt thì thuộc tháng sau. */
  dueDay: number
  /** Số ngày được đóng trễ sau ngày thanh toán; hết thì hóa đơn quá hạn. */
  lateDays: number
  /** Nhắc trước ngày thanh toán bao nhiêu ngày. */
  reminderDays: number
  automaticIssue: boolean
  effectiveFrom: string | null
}

export type RoomUtilitySchedule = Omit<RoomUtilityScheduleInput, 'effectiveFrom'> & {
  id: string
  effectiveFrom: string
  createdAt: string | null
}

/** Các mốc của một tháng mẫu theo cấu hình. */
export type RoomUtilitySchedulePreview = {
  month: string
  closeAt: string
  reminderAt: string
  dueAt: string
  lateUntil: string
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
  charges: RoomUtilityCharge[]
  pricingSnapshot: string
}
export type RoomUtilityHandover = {
  id: string
  previousRepresentativeId: string | null
  representativeId: string
  representativeName?: string | null
  actorId: string
  actorName?: string | null
  action: string
  createdAt: string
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
  pendingReportsOnly?: boolean
}

/** Tìm hóa đơn ở màn BQL, phân trang ở máy chủ. */
export type RoomUtilityBillPageQuery = RoomUtilityBillSearch & {
  /** Id kỳ lưu trú chứa ngày bắt đầu kỳ hóa đơn; bỏ trống = mọi kỳ. */
  stayTermId?: string
  /** Trang, tính từ 0. */
  page?: number
  size?: number
  /** roomCode | period | amount | dueAt; bỏ trống = kỳ mới nhất trước. */
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export type RoomUtilityManagementFilters = {
  roomId: string
  stage: RoomUtilityBillStage | ''
  debtOnly: boolean
}

/** Sự kiện `/user/queue/room-utility-accounts`: trưởng phòng hoặc đề nghị bàn giao của phòng vừa đổi. */
export interface RoomUtilityAccountEvent {
  roomId: string
  action: 'PROPOSED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'APPOINTED' | 'CHECK_IN'
  representativeId: string | null
  proposedRepresentativeId: string | null
  /** Tài khoản điện nước của phòng sau thay đổi; server cũ không gửi trường này. */
  account?: RoomUtilityAccount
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
