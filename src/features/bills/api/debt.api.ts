import { httpClient } from '../../../common/services/axios'
import type {
  ChargeType,
  PaginatedResponse,
  StudentDebt,
  StudentDebtGroup,
  StudentDebtSummary,
} from '../../../common/types'

export interface StudentDebtQuery {
  page: number
  size: number
  group: StudentDebtGroup
  chargeType?: ChargeType
  /** Khóa cột của bảng: item | amount | dueDate | paidAt | status. */
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

/** Màn công nợ của sinh viên: tổng hợp và danh sách khoản phải trả / đã trả. */
export const debtApi = {
  summary: () => httpClient<StudentDebtSummary>('/student/debts/summary', { method: 'POST' }),

  search: (query: StudentDebtQuery) =>
    httpClient<PaginatedResponse<StudentDebt>>('/student/debts/search', {
      method: 'POST',
      body: JSON.stringify(query),
    }),
}
