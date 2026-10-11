import { httpClient } from '../../../common/services/axios'
import { mapRequestTimeline, type RawTimelineItem } from '../../../common/utils/requestTimeline'
import type {
  Bill,
  PaginatedResponse,
  RefundRecipient,
  RoomCheckoutApproveAssetEvaluation,
  RoomCheckoutChecklistAsset,
  RoomTransferAssetEvaluation,
  RoomTransferAttachment,
  RoomTransferLocation,
  RoomTransferRequest,
  RoomTransferRequestStatus,
} from '../../../common/types'

interface RoomTransferRequestDto {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  submittedAt: string
  status: string
  currentLocation: RoomTransferLocation | null
  desiredLocation: RoomTransferLocation | null
  reason: string
  attachments: RoomTransferAttachment[]
  processedNote: string | null
  processedBy: string | null
  processedAt: string | null
  originCheckInId: string | null
  assetInspectionCompletedAt: string | null
  assetEvaluations: RoomTransferAssetEvaluation[] | null
  priceDifferenceAmount: number | null
  compensationAmount: number | null
  settlementRequired: boolean | null
  settlementDueAt: string | null
  settlementBills: Bill[] | null
  refundAmount: number | null
  refundConfirmed: boolean | null
  refundConfirmedBy: string | null
  refundConfirmedAt: string | null
  refundProofs: RoomTransferAttachment[] | null
  settledAt: string | null
  expiredAt: string | null
  forcedCompletionNote: string | null
  forcedCompletionBy: string | null
  forcedCompletionAt: string | null
  postTransferCheckInId: string | null
  postTransferCheckInStatus: RoomTransferRequest['postTransferCheckInStatus']
  refundRecipient: RefundRecipient | null
  priceDifferenceAcknowledged: boolean | null
  priceDifferenceAcknowledgedAt: string | null
  acknowledgedPriceDifference: number | null
  preferredInspectionDate: string | null
  inspectionDate: string | null
  inspectionScheduledBy: string | null
  inspectionScheduledAt: string | null
  inspectionCompletedBy: string | null
  history: RawTimelineItem[]
}

const EMPTY_LOCATION: RoomTransferLocation = { building: '', floor: '', room: '', bed: '' }

function mapResponse(dto: RoomTransferRequestDto): RoomTransferRequest {
  return {
    id: dto.id,
    studentCode: dto.studentCode,
    studentName: dto.studentName,
    faculty: dto.faculty,
    className: dto.className,
    phone: dto.phone,
    email: dto.email,
    submittedAt: dto.submittedAt,
    status: dto.status as RoomTransferRequestStatus,
    currentLocation: dto.currentLocation ?? EMPTY_LOCATION,
    desiredLocation: dto.desiredLocation ?? EMPTY_LOCATION,
    reason: dto.reason,
    attachments: dto.attachments ?? [],
    processedNote: dto.processedNote,
    processedBy: dto.processedBy,
    processedAt: dto.processedAt,
    history: mapRequestTimeline(dto.history ?? [], 'roomTransfer', dto.status),
    originCheckInId: dto.originCheckInId,
    preferredInspectionDate: dto.preferredInspectionDate ?? null,
    inspectionDate: dto.inspectionDate ?? null,
    inspectionScheduledBy: dto.inspectionScheduledBy ?? null,
    inspectionScheduledAt: dto.inspectionScheduledAt ?? null,
    inspectionCompletedBy: dto.inspectionCompletedBy ?? null,
    assetInspectionCompletedAt: dto.assetInspectionCompletedAt ?? null,
    assetEvaluations: dto.assetEvaluations ?? [],
    priceDifferenceAmount: dto.priceDifferenceAmount ?? null,
    compensationAmount: dto.compensationAmount ?? null,
    settlementRequired: dto.settlementRequired ?? false,
    settlementDueAt: dto.settlementDueAt ?? null,
    settlementBills: dto.settlementBills ?? [],
    refundAmount: dto.refundAmount ?? null,
    refundConfirmed: dto.refundConfirmed ?? false,
    refundConfirmedBy: dto.refundConfirmedBy ?? null,
    refundConfirmedAt: dto.refundConfirmedAt ?? null,
    refundProofs: dto.refundProofs ?? [],
    settledAt: dto.settledAt ?? null,
    expiredAt: dto.expiredAt ?? null,
    forcedCompletionNote: dto.forcedCompletionNote ?? null,
    forcedCompletionBy: dto.forcedCompletionBy ?? null,
    forcedCompletionAt: dto.forcedCompletionAt ?? null,
    postTransferCheckInId: dto.postTransferCheckInId ?? null,
    postTransferCheckInStatus: dto.postTransferCheckInStatus ?? null,
    refundRecipient: dto.refundRecipient ?? null,
    priceDifferenceAcknowledged: dto.priceDifferenceAcknowledged ?? false,
    priceDifferenceAcknowledgedAt: dto.priceDifferenceAcknowledgedAt ?? null,
    acknowledgedPriceDifference: dto.acknowledgedPriceDifference ?? null,
  }
}

export interface RoomTransferCreateBody {
  desiredBuildingId: string
  desiredFloorId?: string | null
  desiredRoomId: string
  desiredBedId: string
  reason: string
  attachmentIds?: string[]
  /** Bắt buộc `true` khi phòng mới có chênh lệch giá so với phòng cũ */
  priceDifferenceAcknowledged?: boolean
  /** Ngày đề xuất BQL kiểm tra tài sản phòng hiện tại (yyyy-MM-dd, từ hôm nay) — bắt buộc */
  preferredInspectionDate: string
}

/** Kết quả kiểm tra tài sản phòng cũ — tài sản không gửi lên được BE coi là "ok". */
export interface RoomTransferInspectBody {
  note?: string
  assetEvaluations: RoomCheckoutApproveAssetEvaluation[]
}

/** Trạng thái chưa duyệt (BQL còn xử lý): có thể từ chối và xem trước chênh lệch giá. */
export const TRANSFER_AWAITING_PROCESSING = [
  'pending',
  'inspection_scheduled',
  'inspected',
] as const

export function isTransferAwaitingProcessing(status: RoomTransferRequestStatus): boolean {
  return (TRANSFER_AWAITING_PROCESSING as readonly string[]).includes(status)
}

/** Chứng từ BQL đính kèm khi xác nhận đã hoàn trả tiền thừa cho sinh viên. */
export interface RoomTransferRefundProof {
  proofAttachmentIds: string[]
  note?: string
}

export interface RoomTransferPricePreview {
  priceDifferenceAmount: number | null
  refundAmount: number | null
  // Dùng để giải thích cách tính — có thể thiếu (undefined) nếu BE cũ chưa trả
  currentRoomPrice?: number | null
  desiredRoomPrice?: number | null
  monthlyDifference?: number | null
  remainingMonths?: number | null
  totalMonths?: number | null
  recipient?: RefundRecipient | null
}

export interface RoomTransferSearchQuery {
  page?: number
  size?: number
  keyword?: string
  status?: string
  currentBuilding?: string
  desiredBuilding?: string
  fromDate?: string
  toDate?: string
}

export const roomTransferRequestApi = {
  async create(body: RoomTransferCreateBody): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>('/student/room-transfer-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return mapResponse(dto)
  },

  async getMine(page = 0, size = 10): Promise<PaginatedResponse<RoomTransferRequest>> {
    const res = await httpClient<PaginatedResponse<RoomTransferRequestDto>>(
      `/student/room-transfer-requests?page=${page}&size=${size}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async getById(id: string): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(`/student/room-transfer-requests/${id}`)
    return mapResponse(dto)
  },

  /**
   * Chạy lại đúng công thức tính chênh lệch giá phòng (prorate theo số ngày còn lại của kỳ
   * đã đóng) mà không lưu/không tạo Bill — chỉ dùng khi request còn `pending`, để hiển thị số
   * dự kiến trước khi BQL duyệt. Số này có thể lệch nhẹ so với lúc duyệt chính thức vì phụ
   * thuộc "số ngày còn lại", thay đổi mỗi ngày.
   */
  async previewPrice(id: string): Promise<RoomTransferPricePreview> {
    return httpClient<RoomTransferPricePreview>(
      `/student/room-transfer-requests/${id}/price-preview`,
    )
  },

  async previewPriceAdmin(id: string): Promise<RoomTransferPricePreview> {
    return httpClient<RoomTransferPricePreview>(
      `/management/room-transfer-requests/${id}/price-preview`,
    )
  },

  /**
   * Xem trước chênh lệch giá trước cả khi tạo yêu cầu — chỉ cần desiredRoomId, BE tự lấy phòng
   * hiện tại từ hồ sơ lưu trú của sinh viên đăng nhập. Dùng cùng công thức chính thức
   * (calculatePriceDifference) nên số trả về chính xác, không phải ước tính thô.
   */
  async previewPriceForRoom(desiredRoomId: string): Promise<RoomTransferPricePreview> {
    return httpClient<RoomTransferPricePreview>(
      `/student/room-transfer-requests/price-preview?desiredRoomId=${encodeURIComponent(desiredRoomId)}`,
    )
  },

  async search(
    query: RoomTransferSearchQuery = {},
  ): Promise<PaginatedResponse<RoomTransferRequest>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.status) params.set('status', query.status)
    if (query.currentBuilding) params.set('currentBuilding', query.currentBuilding)
    if (query.desiredBuilding) params.set('desiredBuilding', query.desiredBuilding)
    if (query.fromDate) params.set('fromDate', query.fromDate)
    if (query.toDate) params.set('toDate', query.toDate)
    const res = await httpClient<PaginatedResponse<RoomTransferRequestDto>>(
      `/management/room-transfer-requests?${params.toString()}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  /** Bước 1 (BQL): tiếp nhận yêu cầu và chốt ngày kiểm tra tài sản phòng cũ; BE gửi ngày này cho sinh viên. */
  async accept(id: string, inspectionDate: string, note?: string): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/accept`,
      { method: 'PUT', body: JSON.stringify({ inspectionDate, note: note || null }) },
    )
    return mapResponse(dto)
  },

  /** Bước 2 (BQL): lưu kết quả kiểm tra tài sản phòng cũ (đền bù được lập hoá đơn khi duyệt). */
  async inspect(id: string, body: RoomTransferInspectBody): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/inspection`,
      {
        method: 'PUT',
        body: JSON.stringify({ note: body.note || null, assetEvaluations: body.assetEvaluations }),
      },
    )
    return mapResponse(dto)
  },

  /** Tài sản phòng hiện tại (phòng cũ) của sinh viên, kèm hư hại đã báo lúc nhận phòng. */
  async getAssetChecklist(id: string): Promise<RoomCheckoutChecklistAsset[]> {
    return httpClient<RoomCheckoutChecklistAsset[]>(
      `/management/room-transfer-requests/${id}/asset-checklist`,
    )
  },

  /**
   * Bước 3 (BQL): duyệt yêu cầu ĐÃ kiểm tra tài sản phòng cũ (status `inspected`). Đền bù đã ghi nhận lúc
   * kiểm tra được lập hoá đơn tất toán khi duyệt. Khi phòng mới rẻ hơn (KTX phải hoàn trả) bắt buộc kèm
   * `refund` = chứng từ đã hoàn trả.
   */
  async approve(
    id: string,
    note?: string,
    refund?: RoomTransferRefundProof,
  ): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/approve`,
      {
        method: 'PUT',
        body: JSON.stringify({
          note: note ?? null,
          refunded: Boolean(refund),
          refundProofAttachmentIds: refund?.proofAttachmentIds ?? [],
          refundNote: refund?.note || null,
        }),
      },
    )
    return mapResponse(dto)
  },

  async reject(id: string, note?: string): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/reject`,
      {
        method: 'PUT',
        body: JSON.stringify({ note: note ?? null }),
      },
    )
    return mapResponse(dto)
  },

  async forceComplete(id: string, reason: string): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/force-complete`,
      {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      },
    )
    return mapResponse(dto)
  },

  async markRefunded(id: string, refund: RoomTransferRefundProof): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/mark-refunded`,
      {
        method: 'PUT',
        body: JSON.stringify({
          note: refund.note || null,
          proofAttachmentIds: refund.proofAttachmentIds,
        }),
      },
    )
    return mapResponse(dto)
  },
}
