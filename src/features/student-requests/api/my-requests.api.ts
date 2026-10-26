import { httpClient } from '../../../common/services/axios'
import { filterBody } from '../../../common/utils/search-body'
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
    const res = await httpClient<PaginatedResponse<StudentRequestSummaryDto>>(
      '/student/requests/search',
      {
        method: 'POST',
        body: filterBody(query),
      },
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
