import { httpClient } from '../../../common/services/axios'
import type {
  PaginatedResponse,
  RoomTransferAttachment,
  RoomTransferHistoryItem,
  SupportMaintenanceIssueType,
  SupportMaintenancePriority,
  SupportMaintenanceRequest,
  SupportMaintenanceStatus,
} from '../../../common/types'

interface SupportMaintenanceRequestDto {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  title: string
  description: string
  issueType: string
  issueLocation: string
  priority: string
  status: string
  building: string | null
  room: string | null
  submittedAt: string
  attachments: RoomTransferAttachment[]
  processedNote: string | null
  processedBy: string | null
  processedAt: string | null
  source: string
  originCheckInAssetId: string | null
}

function mapHistory(dto: SupportMaintenanceRequestDto): RoomTransferHistoryItem[] {
  const items: RoomTransferHistoryItem[] = [
    {
      id: 'submitted',
      labelKey: 'supportMaintenance.history.submitted',
      occurredAt: dto.submittedAt,
      state: 'completed',
    },
  ]
  if (dto.status === 'pending') {
    items.push({
      id: 'awaiting_approval',
      labelKey: 'supportMaintenance.history.awaitingApproval',
      occurredAt: dto.submittedAt,
      state: 'current',
    })
  } else {
    items.push({
      id: dto.status,
      labelKey: `supportMaintenance.history.${dto.status}`,
      occurredAt: dto.processedAt ?? undefined,
      state: 'completed',
    })
  }
  return items
}

function mapResponse(dto: SupportMaintenanceRequestDto): SupportMaintenanceRequest {
  return {
    id: dto.id,
    studentCode: dto.studentCode,
    studentName: dto.studentName,
    faculty: dto.faculty,
    className: dto.className,
    phone: dto.phone,
    email: dto.email,
    title: dto.title,
    description: dto.description,
    issueType: dto.issueType as SupportMaintenanceIssueType,
    priority: dto.priority as SupportMaintenancePriority,
    status: dto.status as SupportMaintenanceStatus,
    building: dto.building ?? '',
    room: dto.room ?? '',
    submittedAt: dto.submittedAt,
    attachmentNames: (dto.attachments ?? []).map((attachment) => attachment.name),
    history: mapHistory(dto),
  }
}

export interface SupportMaintenanceCreateBody {
  issueType: string
  issueLocation: string
  priority: string
  title: string
  description: string
  attachmentIds?: string[]
}

export interface SupportMaintenanceSearchQuery {
  page?: number
  size?: number
  keyword?: string
  status?: string
  priority?: string
  issueType?: string
  buildingId?: string
}

export const supportMaintenanceRequestApi = {
  async create(body: SupportMaintenanceCreateBody): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>('/support-maintenance-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return mapResponse(dto)
  },

  async getMine(page = 0, size = 10): Promise<PaginatedResponse<SupportMaintenanceRequest>> {
    const res = await httpClient<PaginatedResponse<SupportMaintenanceRequestDto>>(
      `/support-maintenance-requests/me?page=${page}&size=${size}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async getById(id: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/support-maintenance-requests/${id}`,
    )
    return mapResponse(dto)
  },

  async search(
    query: SupportMaintenanceSearchQuery = {},
  ): Promise<PaginatedResponse<SupportMaintenanceRequest>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.status) params.set('status', query.status)
    if (query.priority) params.set('priority', query.priority)
    if (query.issueType) params.set('issueType', query.issueType)
    if (query.buildingId) params.set('buildingId', query.buildingId)
    const res = await httpClient<PaginatedResponse<SupportMaintenanceRequestDto>>(
      `/support-maintenance-requests?${params.toString()}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async approve(id: string, note?: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/support-maintenance-requests/${id}/approve`,
      { method: 'PUT', body: JSON.stringify({ note: note ?? null }) },
    )
    return mapResponse(dto)
  },

  async reject(id: string, note?: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/support-maintenance-requests/${id}/reject`,
      { method: 'PUT', body: JSON.stringify({ note: note ?? null }) },
    )
    return mapResponse(dto)
  },
}
