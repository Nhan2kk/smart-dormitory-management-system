import type { AssetRecord } from './asset.type'
import type { Bill } from './bill.type'
import type {
  RoomTransferAssetEvaluation,
  RefundRecipient,
  RoomTransferAttachment,
  RoomTransferHistoryItem,
} from './room-transfer-request.type'
import type { CostResponsibility } from './support-maintenance-request.type'

/**
 * pending → inspection_scheduled (BQL tiếp nhận + hẹn ngày kiểm tra) → inspected (đã kiểm tra tài
 * sản, không còn khoản sinh viên phải nộp: chờ hoàn tiền & duyệt) | awaiting_settlement (sinh viên
 * còn phải thanh toán) → approved. `rejected` có thể xảy ra ở pending.
 */
export type RoomCheckoutRequestStatus =
  | 'pending'
  | 'inspection_scheduled'
  | 'inspected'
  | 'awaiting_settlement'
  | 'approved'
  | 'rejected'
  | 'expired'

export type RoomCheckoutExtraCharge = {
  title: string
  relatedAsset: string | null
  amount: number
  note: string | null
}

export type RoomCheckoutRequest = {
  id: string
  /** normal: sinh viên tự gửi; term_end: hệ thống tạo trước khi hết kỳ 14 ngày (không tự hết hạn). */
  requestType?: 'normal' | 'term_end'
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  room: string
  floor: string
  bed: string
  building: string
  submittedAt: string
  expectedCheckoutDate: string
  // Ngày sinh viên đề xuất BQL có thể kiểm tra phòng (≤ ngày dự kiến trả)
  preferredInspectionDate: string | null
  // Ngày BQL chốt kiểm tra phòng (gửi lại cho sinh viên khi tiếp nhận)
  inspectionDate: string | null
  inspectionScheduledBy: string | null
  inspectionCompletedBy: string | null
  status: RoomCheckoutRequestStatus
  reason: string
  studentNote: string
  attachments: RoomTransferAttachment[]
  history: RoomTransferHistoryItem[]
  // Các field cọc đã ngừng dùng (BE luôn trả 0) — giữ lại để không vỡ kiểu dữ liệu
  depositAmount: number | null
  totalIncurredCost: number | null
  totalPaidCost: number | null
  outstandingDebt: number | null
  depositRefundAmount: number | null
  remainingDebtAfterDeposit: number | null
  settledAt: string | null
  bills: Bill[]
  // Kiểm tra tài sản — chỉ có giá trị sau khi BQL duyệt
  assetEvaluations: RoomTransferAssetEvaluation[]
  assetInspectionCompletedAt: string | null
  compensationAmount: number | null
  // Hoàn tiền thuê theo số tháng chưa ở. `rentRefundAmount` là số gộp TRƯỚC cấn trừ nợ
  rentRefundAmount: number | null
  debtOffsetAmount: number | null
  refundPayoutAmount: number | null
  monthlyRentPrice: number | null
  usedMonths: number | null
  remainingMonths: number | null
  totalMonths: number | null
  refundConfirmed: boolean
  refundConfirmedBy: string | null
  refundConfirmedAt: string | null
  refundProofs: RoomTransferAttachment[]
  settlementRequired: boolean
  forcedCompletionNote: string | null
  forcedCompletionBy: string | null
  forcedCompletionAt: string | null
  // Thời điểm sinh viên thật sự rời phòng; null = chưa rời (vẫn giữ giường đến hết ngày trả phòng)
  vacatedAt: string | null
  // Cảnh báo công nợ khi `awaiting_settlement`; null nếu không có
  settlementMessage: string | null
  settlementActionPath: string | null
  refundRecipient: RefundRecipient | null
}

/** Hư hại sinh viên đã báo lúc nhận phòng — BQL không tính đền bù khoản này. */
export type RoomCheckoutAssetBaseline = {
  status: 'ok' | 'issue'
  issueType: string | null
  note: string | null
  evidence: { id: string; name: string; url?: string }[]
  reportedAt: string | null
}

export type RoomCheckoutChecklistAsset = AssetRecord & {
  checkInBaseline: RoomCheckoutAssetBaseline | null
}

export type RoomCheckoutApproveAssetEvaluation = {
  assetId: string
  status: 'ok' | 'issue'
  issueType?: string
  note?: string
  evidenceAttachmentIds?: string[]
  costAmount?: number
  costResponsibility?: CostResponsibility
}

/** Xem trước tiền hoàn — số tối đa (chưa tính đền bù BQL nhập lúc duyệt), BE mới là nguồn sự thật. */
export type RoomCheckoutInspectBody = {
  note?: string
  assetEvaluations?: RoomCheckoutApproveAssetEvaluation[]
  extraCharges?: RoomCheckoutExtraCharge[]
}

export type RoomCheckoutRefundPreview = {
  refundAmount: number | null
  monthlyRentPrice: number | null
  usedMonths: number | null
  remainingMonths: number | null
  totalMonths: number | null
  expectedCheckoutDate: string
  outstandingDebt: number | null
  debtOffsetAmount: number | null
  refundPayoutAmount: number | null
  remainingDebtAfterOffset: number | null
  recipient: RefundRecipient | null
}
