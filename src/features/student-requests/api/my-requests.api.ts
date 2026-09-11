import { httpClient } from '../../../common/services/axios'
import type {
  BillStatus,
  PaginatedResponse,
  StudentRequest,
  StudentRequestKind,
  StudentRequestStatus,
} from '../../../common/types'

interface StudentRequestSummaryDto {
  id: string
  kind: string
  summary: string
  submittedAt: string
  status: string
  billId: string | null
  billStatus: string | null
}

export interface MyRequestsQuery {
  page?: number
  size?: number
  kind?: StudentRequestKind
  keyword?: string
  fromDate?: string
  toDate?: string
}

export const myRequestsApi = {
  async getMine(query: MyRequestsQuery = {}): Promise<PaginatedResponse<StudentRequest>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.kind) params.set('kind', query.kind)
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.fromDate) params.set('fromDate', query.fromDate)
    if (query.toDate) params.set('toDate', query.toDate)
    const res = await httpClient<PaginatedResponse<StudentRequestSummaryDto>>(
      `/student/requests?${params.toString()}`,
    )
    return {
      ...res,
      content: res.content.map((dto) => ({
        id: dto.id,
        kind: dto.kind as StudentRequestKind,
        summary: dto.summary,
        submittedAt: dto.submittedAt,
        status: dto.status as StudentRequestStatus,
        billId: dto.billId,
        billStatus: dto.billStatus as BillStatus | null,
      })),
    }
  },
}
