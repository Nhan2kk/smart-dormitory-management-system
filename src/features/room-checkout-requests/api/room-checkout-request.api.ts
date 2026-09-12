import { httpClient } from '../../../common/services/axios'
import { mapRequestTimeline, type RawTimelineItem } from '../../../common/utils/requestTimeline'
import type {
  Bill,
  PaginatedResponse,
  RoomCheckoutExtraCharge,
  RoomCheckoutRequest,
  RoomCheckoutRequestStatus,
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
  }
}

export interface RoomCheckoutCreateBody {
  expectedCheckoutDate: string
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
}

export interface RoomCheckoutApproveBody {
  note?: string
  extraCharges?: RoomCheckoutExtraCharge[]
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
      `/student/room-checkout-requests?page=${page}&size=${size}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async getById(id: string): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(`/student/room-checkout-requests/${id}`)
    return mapResponse(dto)
  },

  async search(
    query: RoomCheckoutSearchQuery = {},
  ): Promise<PaginatedResponse<RoomCheckoutRequest>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.status) params.set('status', query.status)
    if (query.building) params.set('building', query.building)
    if (query.room) params.set('room', query.room)
    const res = await httpClient<PaginatedResponse<RoomCheckoutRequestDto>>(
      `/management/room-checkout-requests?${params.toString()}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async approve(id: string, body: RoomCheckoutApproveBody = {}): Promise<RoomCheckoutRequest> {
    const dto = await httpClient<RoomCheckoutRequestDto>(
      `/management/room-checkout-requests/${id}/approve`,
      {
        method: 'PUT',
        body: JSON.stringify({ note: body.note ?? null, extraCharges: body.extraCharges ?? [] }),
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
}
