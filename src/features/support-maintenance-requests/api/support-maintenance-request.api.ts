import { httpClient } from '../../../common/services/axios'
import { mapRequestTimeline, type RawTimelineItem } from '../../../common/utils/requestTimeline'
import type {
  Bill,
  CostResponsibility,
  PaginatedResponse,
  RoomTransferAttachment,
  StudentFeedbackHistoryItem,
  SupportMaintenanceIssueLocation,
  SupportMaintenanceIssueType,
  SupportMaintenancePriority,
  SupportMaintenanceRequest,
  SupportMaintenanceSource,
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
  receivedAt: string | null
  repairedAt: string | null
  costAmount: number | null
  costResponsibility: string | null
  billId: string | null
  bill: Bill | null
  completedAt: string | null
  completedBy: string | null
  studentFeedbackAt: string | null
  studentFeedbackNote: string | null
  studentFeedbackAttachments: RoomTransferAttachment[] | null
  studentFeedbackHistory: StudentFeedbackHistoryItem[] | null
  reopenCount: number
  history: RawTimelineItem[]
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
    issueLocation: dto.issueLocation as SupportMaintenanceIssueLocation,
    priority: dto.priority as SupportMaintenancePriority,
    status: dto.status as SupportMaintenanceStatus,
    building: dto.building ?? '',
    room: dto.room ?? '',
    submittedAt: dto.submittedAt,
    attachments: dto.attachments ?? [],
    processedNote: dto.processedNote,
    processedBy: dto.processedBy,
    processedAt: dto.processedAt,
    source: dto.source as SupportMaintenanceSource,
    originCheckInAssetId: dto.originCheckInAssetId,
    receivedAt: dto.receivedAt,
    repairedAt: dto.repairedAt,
    costAmount: dto.costAmount,
    costResponsibility: dto.costResponsibility as CostResponsibility | null,
    billId: dto.billId,
    bill: dto.bill,
    completedAt: dto.completedAt,
    completedBy: dto.completedBy,
    studentFeedbackAt: dto.studentFeedbackAt,
    studentFeedbackNote: dto.studentFeedbackNote,
    studentFeedbackAttachments: dto.studentFeedbackAttachments ?? [],
    studentFeedbackHistory: dto.studentFeedbackHistory ?? [],
    reopenCount: dto.reopenCount,
    history: mapRequestTimeline(dto.history ?? [], 'supportMaintenance', dto.status),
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

export interface SupportMaintenanceRepairBody {
  note?: string
  costAmount?: number
  costResponsibility?: CostResponsibility
}

export interface SupportMaintenanceConfirmBody {
  result: 'done' | 'not_done'
  note?: string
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
    const dto = await httpClient<SupportMaintenanceRequestDto>('/student/maintenance-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return mapResponse(dto)
  },

  async getMine(page = 0, size = 10): Promise<PaginatedResponse<SupportMaintenanceRequest>> {
    const res = await httpClient<PaginatedResponse<SupportMaintenanceRequestDto>>(
      `/student/maintenance-requests?page=${page}&size=${size}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async getById(id: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/student/maintenance-requests/${id}`,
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
      `/management/maintenance-requests?${params.toString()}`,
    )
    return { ...res, content: res.content.map(mapResponse) }
  },

  async receive(id: string, note?: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/management/maintenance-requests/${id}/receive`,
      { method: 'PUT', body: JSON.stringify({ note: note ?? null }) },
    )
    return mapResponse(dto)
  },

  async reject(id: string, note?: string): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/management/maintenance-requests/${id}/reject`,
      { method: 'PUT', body: JSON.stringify({ note: note ?? null }) },
    )
    return mapResponse(dto)
  },

  async repair(id: string, body: SupportMaintenanceRepairBody): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/management/maintenance-requests/${id}/repair`,
      { method: 'PUT', body: JSON.stringify(body) },
    )
    return mapResponse(dto)
  },

  async confirm(
    id: string,
    body: SupportMaintenanceConfirmBody,
  ): Promise<SupportMaintenanceRequest> {
    const dto = await httpClient<SupportMaintenanceRequestDto>(
      `/student/maintenance-requests/${id}/confirmation`,
      { method: 'PUT', body: JSON.stringify(body) },
    )
    return mapResponse(dto)
  },
}
