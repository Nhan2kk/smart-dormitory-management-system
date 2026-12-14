import { httpClient } from '../../../common/services/axios'
import { filterBody } from '../../../common/utils/search-body'
import { mapRequestTimeline, type RawTimelineItem } from '../../../common/utils/requestTimeline'
import type {
  Bill,
  PaginatedResponse,
  RefundRecipient,
  RoomCheckoutChecklistAsset,
  RoomCheckoutInspectBody,
  RoomCheckoutRefundPreview,
  RoomCheckoutRequest,
  RoomCheckoutRequestStatus,
  RoomTransferAssetEvaluation,
  RoomTransferAttachment,
} from '../../../common/types'

interface RoomCheckoutRequestDto {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  building: string
  floor: string | null
  room: string
  bed: string
  submittedAt: string
  expectedCheckoutDate: string
  preferredInspectionDate: string | null
  inspectionDate: string | null
  inspectionScheduledBy: string | null
  inspectionCompletedBy: string | null
  status: string
  reason: string
  studentNote: string | null
  attachments: RoomTransferAttachment[]
  processedNote: string | null
  processedBy: string | null
  processedAt: string | null
  history: RawTimelineItem[]
  depositAmount: number | null
  totalIncurredCost: number | null
  totalPaidCost: number | null
  outstandingDebt: number | null
  depositRefundAmount: number | null
  remainingDebtAfterDeposit: number | null
  settledAt: string | null
  bills: Bill[] | null
  assetEvaluations: RoomTransferAssetEvaluation[] | null
  assetInspectionCompletedAt: string | null
  compensationAmount: number | null
  rentRefundAmount: number | null
  debtOffsetAmount: number | null
  refundPayoutAmount: number | null
  monthlyRentPrice: number | null
  usedMonths: number | null
  remainingMonths: number | null
  totalMonths: number | null
  refundConfirmed: boolean | null
  refundConfirmedBy: string | null
  refundConfirmedAt: string | null
  refundProofs: RoomTransferAttachment[] | null
  settlementRequired: boolean | null
  forcedCompletionNote: string | null
  forcedCompletionBy: string | null
  forcedCompletionAt: string | null
  vacatedAt: string | null
  settlementMessage: string | null
  settlementActionPath: string | null
  refundRecipient: RefundRecipient | null
  requestType?: 'normal' | 'term_end' | null
}

function mapResponse(dto: RoomCheckoutRequestDto): RoomCheckoutRequest {
  return {
    id: dto.id,
    studentCode: dto.studentCode,
    studentName: dto.studentName,
    faculty: dto.faculty,
    className: dto.className,
    phone: dto.phone,
    email: dto.email,
    building: dto.building,
    floor: dto.floor ?? '',
    room: dto.room,
    bed: dto.bed,
    submittedAt: dto.submittedAt,
    expectedCheckoutDate: dto.expectedCheckoutDate,
    preferredInspectionDate: dto.preferredInspectionDate ?? null,
    inspectionDate: dto.inspectionDate ?? null,
    inspectionScheduledBy: dto.inspectionScheduledBy ?? null,
    inspectionCompletedBy: dto.inspectionCompletedBy ?? null,
    status: dto.status as RoomCheckoutRequestStatus,
    reason: dto.reason,
    studentNote: dto.studentNote ?? '',
    attachments: dto.attachments ?? [],
    history: mapRequestTimeline(dto.history ?? [], 'roomCheckout', dto.status),
    depositAmount: dto.depositAmount,
    totalIncurredCost: dto.totalIncurredCost,
    totalPaidCost: dto.totalPaidCost,
    outstandingDebt: dto.outstandingDebt,
    depositRefundAmount: dto.depositRefundAmount,
    remainingDebtAfterDeposit: dto.remainingDebtAfterDeposit,
    settledAt: dto.settledAt,
    bills: dto.bills ?? [],
    assetEvaluations: dto.assetEvaluations ?? [],
    assetInspectionCompletedAt: dto.assetInspectionCompletedAt ?? null,
    compensationAmount: dto.compensationAmount ?? null,
    rentRefundAmount: dto.rentRefundAmount ?? null,
    debtOffsetAmount: dto.debtOffsetAmount ?? null,
    refundPayoutAmount: dto.refundPayoutAmount ?? null,
    monthlyRentPrice: dto.monthlyRentPrice ?? null,
    usedMonths: dto.usedMonths ?? null,
    remainingMonths: dto.remainingMonths ?? null,
    totalMonths: dto.totalMonths ?? null,
    refundConfirmed: dto.refundConfirmed ?? false,
    refundConfirmedBy: dto.refundConfirmedBy ?? null,
    refundConfirmedAt: dto.refundConfirmedAt ?? null,
    refundProofs: dto.refundProofs ?? [],
    settlementRequired: dto.settlementRequired ?? false,
    forcedCompletionNote: dto.forcedCompletionNote ?? null,
    forcedCompletionBy: dto.forcedCompletionBy ?? null,
    forcedCompletionAt: dto.forcedCompletionAt ?? null,
    vacatedAt: dto.vacatedAt ?? null,
    settlementMessage: dto.settlementMessage ?? null,
    settlementActionPath: dto.settlementActionPath ?? null,
    refundRecipient: dto.refundRecipient ?? null,
    requestType: dto.requestType ?? 'normal',
  }
}

export interface RoomCheckoutCreateBody {
  expectedCheckoutDate: string
  /** Ngày sinh viên đề xuất BQL kiểm tra phòng: hôm nay ≤ ngày này < expectedCheckoutDate */
  preferredInspectionDate: string
  reason: string
  studentNote?: string
  attachmentIds?: string[]
}

export interface RoomCheckoutSearchQuery {
  page?: number
  size?: number
  keyword?: string
  status?: string
  building?: string
  room?: string
  /** normal | term_end (Hết kỳ) */
  requestType?: string
  /** Id kỳ lưu trú, lọc theo ngày gửi; bỏ trống = mọi kỳ. */
  stayTermId?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

/** Chứng từ BQL đính kèm khi KTX còn phải chi trả tiền hoàn cho sinh viên sau cấn trừ nợ. */
export interface RoomCheckoutRefundProof {
  proofAttachmentIds: string[]
  note?: string
}

export interface RoomCheckoutApproveBody {
  note?: string
  /** Bắt buộc khi KTX còn phải chi trả tiền hoàn cho sinh viên (refundPayoutAmount > 0) */
  refund?: RoomCheckoutRefundProof
}

export interface RoomCheckoutAcceptBody {
  /** Ngày BQL kiểm tra phòng: hôm nay ≤ ngày này < expectedCheckoutDate */
  inspectionDate: string
  note?: string
}

export const roomCheckoutRequestApi = {
  async create(body: RoomCheckoutCreateBody): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>('/student/room-checkout-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return mapResponse(dto)
  },

  async getMine(page = 0, size = 10): Promise<PaginatedResponse<RoomCheckoutRequest>> {
    const res = await httpClient<PaginatedResponse<RoomCheckoutRequestDto>>(
      '/student/room-checkout-requests/search',
      {
        method: 'POST',
        body: filterBody({ page, size }),
      },
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async getById(id: string): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>('/student/room-checkout-requests/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
    return mapResponse(dto)
  },

  async search(
    query: RoomCheckoutSearchQuery = {},
  ): Promise<PaginatedResponse<RoomCheckoutRequest>> {
    const res = await httpClient<PaginatedResponse<RoomCheckoutRequestDto>>(
      '/management/room-checkout-requests/search',
      {
        method: 'POST',
        body: filterBody(query),
      },
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  /** BQL tiếp nhận yêu cầu và chốt ngày kiểm tra phòng; BE gửi ngày này về cho sinh viên. */
  async accept(id: string, body: RoomCheckoutAcceptBody): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/accept`,
      {
        method: 'PUT',
        body: JSON.stringify({ inspectionDate: body.inspectionDate, note: body.note || null }),
      },
    )
    return mapResponse(dto)
  },

  /** Lưu kết quả kiểm tra tài sản + khoản phát sinh. BE cấn trừ nợ rồi chuyển trạng thái. */
  async inspect(id: string, body: RoomCheckoutInspectBody): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/inspection`,
      {
        method: 'PUT',
        body: JSON.stringify({
          note: body.note || null,
          assetEvaluations: body.assetEvaluations ?? [],
          extraCharges: body.extraCharges ?? [],
        }),
      },
    )
    return mapResponse(dto)
  },

  /** Tài sản phòng đang ở kèm `checkInBaseline` (hư hại sinh viên đã báo lúc nhận phòng). */
  async getAssetChecklist(id: string): Promise<RoomCheckoutChecklistAsset[]> {
    return httpClient<RoomCheckoutChecklistAsset[]>(
      '/management/room-checkout-requests/asset-checklist',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
    )
  },

  /** Dùng khi `inspection_scheduled` (xem trước lúc kiểm tra tài sản; 409 nếu trạng thái khác). Số trả về là mức tối đa — BE tính lại lúc duyệt. */
  async previewRefund(id: string): Promise<RoomCheckoutRefundPreview> {
    return httpClient<RoomCheckoutRefundPreview>(
      '/management/room-checkout-requests/refund-preview',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
    )
  },

  async approve(id: string, body: RoomCheckoutApproveBody = {}): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/approve`,
      {
        method: 'PUT',
        body: JSON.stringify({
          note: body.note || null,
          refunded: Boolean(body.refund),
          refundProofAttachmentIds: body.refund?.proofAttachmentIds ?? [],
          refundNote: body.refund?.note || null,
        }),
      },
    )
    return mapResponse(dto)
  },

  async reject(id: string, note?: string): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/reject`,
      {
        method: 'PUT',
        body: JSON.stringify({ note: note ?? null }),
      },
    )
    return mapResponse(dto)
  },

  async forceComplete(id: string, reason: string): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/force-complete`,
      {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      },
    )
    return mapResponse(dto)
  },
}
