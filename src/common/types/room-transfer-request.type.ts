import type { Bill } from './bill.type'
import type { CostResponsibility } from './support-maintenance-request.type'

/**
 * pending (chờ BQL tiếp nhận) → inspection_scheduled (đã hẹn kiểm tra phòng cũ) → inspected (đã kiểm tra tài
 * sản, chờ duyệt) → approved | awaiting_settlement. Có thể từ chối ở 3 trạng thái đầu.
 */
export type RoomTransferRequestStatus =
  | 'pending'
  | 'inspection_scheduled'
  | 'inspected'
  | 'awaiting_settlement'
  | 'approved'
  | 'rejected'
  | 'expired'

export type RoomTransferLocation = {
  buildingId?: string | null
  building: string
  floorId?: string | null
  floor: string
  roomId?: string | null
  room: string
  bedId?: string | null
  bed: string
}

export type RoomTransferAttachment = {
  id: string
  name: string
  size: string
  kind: 'document' | 'image'
  url?: string
}

export type RoomTransferHistoryItem = {
  id: string
  labelKey: string
  occurredAt?: string
  state: 'completed' | 'current'
}

export type RoomTransferAssetEvaluation = {
  assetId: string
  assetCode: string
  assetName: string
  status: 'ok' | 'issue'
  issueType: string | null
  note: string | null
  evidence: RoomTransferAttachment[]
  costAmount: number | null
  costResponsibility: CostResponsibility | null
}

/** Người nhận tiền hoàn: thông tin sinh viên + tài khoản ngân hàng (các trường tài khoản có thể null). */
export type RefundRecipient = {
  studentId: string
  studentCode: string
  fullName: string
  faculty: string | null
  className: string | null
  phone: string | null
  email: string | null
  accountHolder: string | null
  accountNumber: string | null
  bankName: string | null
  bankBranch: string | null
}

export type RoomTransferRequest = {
  id: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  submittedAt: string
  status: RoomTransferRequestStatus
  currentLocation: RoomTransferLocation
  desiredLocation: RoomTransferLocation
  reason: string
  attachments: RoomTransferAttachment[]
  processedNote?: string | null
  processedBy?: string | null
  processedAt?: string | null
  history: RoomTransferHistoryItem[]
  originCheckInId?: string | null
  // Hẹn kiểm tra tài sản phòng cũ (sinh viên đề xuất ngày, BQL chốt ngày khi tiếp nhận)
  preferredInspectionDate: string | null
  inspectionDate: string | null
  inspectionScheduledBy: string | null
  inspectionScheduledAt: string | null
  inspectionCompletedBy: string | null
  // Kiểm tra tài sản (có giá trị từ trạng thái inspected) + tất toán (sau khi BQL duyệt)
  assetInspectionCompletedAt: string | null
  assetEvaluations: RoomTransferAssetEvaluation[]
  priceDifferenceAmount: number | null
  compensationAmount: number | null
  settlementRequired: boolean
  settlementDueAt: string | null
  settlementBills: Bill[]
  // Hoàn trả — có giá trị khi phòng mới rẻ hơn phòng cũ. Không có hạn xử lý.
  refundAmount: number | null
  refundConfirmed: boolean
  refundConfirmedBy: string | null
  refundConfirmedAt: string | null
  // Chứng từ BQL đính kèm khi xác nhận đã hoàn trả tiền thừa
  refundProofs: RoomTransferAttachment[]
  settledAt: string | null
  expiredAt: string | null
  forcedCompletionNote: string | null
  forcedCompletionBy: string | null
  forcedCompletionAt: string | null
  refundRecipient: RefundRecipient | null
  // Sinh viên xác nhận khoản chênh lệch lúc tạo yêu cầu (dương = nộp thêm, âm = nhận hoàn)
  priceDifferenceAcknowledged: boolean
  priceDifferenceAcknowledgedAt: string | null
  acknowledgedPriceDifference: number | null
  // Biên bản nhận phòng mới, sinh ra khi chuyển phòng hoàn tất (null nếu chưa hoàn tất)
  postTransferCheckInId: string | null
  postTransferCheckInStatus: 'pending' | 'completed' | 'cancelled' | null
}

export type RoomTransferPlace = {
  building: string
  room: string
  bed: string
}

export type RoomTransferFormDraft = {
  desiredBuildingId: string
  desiredFloorId: string
  desiredRoomId: string
  desiredBedId: string
  description: string
  attachmentIds: string[]
  /** Ngày sinh viên đề xuất BQL kiểm tra tài sản phòng hiện tại (yyyy-MM-dd, từ hôm nay). */
  preferredInspectionDate: string
  // Sinh viên tick xác nhận chênh lệch; `priceDifferenceRequired` do form đặt khi có chênh lệch
  priceDifferenceAcknowledged: boolean
  priceDifferenceRequired: boolean
}

export type UpdateRoomTransferDraft = <K extends keyof RoomTransferFormDraft>(
  key: K,
  value: RoomTransferFormDraft[K],
) => void
