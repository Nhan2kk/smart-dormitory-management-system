import type { AssetRecord } from './asset.type'
import type { Bill } from './bill.type'
import type {
  RoomTransferAssetEvaluation,
  RoomTransferAttachment,
  RoomTransferHistoryItem,
} from './room-transfer-request.type'
import type { CostResponsibility } from './support-maintenance-request.type'

export type RoomCheckoutRequestStatus = 'pending' | 'awaiting_settlement' | 'approved' | 'rejected'

export type RoomCheckoutExtraCharge = {
  title: string
  relatedAsset: string | null
  amount: number
  note: string | null
}

export type RoomCheckoutRequest = {
  id: string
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
}
