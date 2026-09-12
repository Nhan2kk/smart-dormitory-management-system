import { httpClient } from '../../../common/services/axios'
import { mapRequestTimeline, type RawTimelineItem } from '../../../common/utils/requestTimeline'
import type {
  PaginatedResponse,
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
    history: mapRequestTimeline(dto.history ?? [], 'roomTransfer', dto.status),
    originCheckInId: dto.originCheckInId,
  }
}

export interface RoomTransferCreateBody {
  desiredBuildingId: string
  desiredFloorId?: string | null
  desiredRoomId: string
  desiredBedId: string
  reason: string
  attachmentIds?: string[]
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

  async approve(id: string, note?: string): Promise<RoomTransferRequest> {
    const dto = await httpClient<RoomTransferRequestDto>(
      `/management/room-transfer-requests/${id}/approve`,
      {
        method: 'PUT',
        body: JSON.stringify({ note: note ?? null }),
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
}
