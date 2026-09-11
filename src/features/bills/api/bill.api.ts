import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type { Bill, PaginatedResponse } from '../../../common/types'

export interface BillSearchQuery {
  page?: number
  size?: number
  studentId?: string
  status?: string
  billType?: string
  keyword?: string
}

export const billApi = {
  async getMine(page = 0, size = 10, status?: string): Promise<PaginatedResponse<Bill>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set('status', status)
    return httpClient<PaginatedResponse<Bill>>(`/student/bills?${params.toString()}`)
  },

  async getById(id: string): Promise<Bill | null> {
    try {
      return await httpClient<Bill>(`/student/bills/${id}`)
    } catch (error) {
      if (isNotFoundError(error)) return null
      throw error
    }
  },

  async pay(id: string, paymentMethod: string): Promise<Bill> {
    return httpClient<Bill>(`/student/bills/${id}/payment`, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod }),
    })
  },

  async search(query: BillSearchQuery = {}): Promise<PaginatedResponse<Bill>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.studentId) params.set('studentId', query.studentId)
    if (query.status) params.set('status', query.status)
    if (query.billType) params.set('billType', query.billType)
    if (query.keyword) params.set('keyword', query.keyword)
    return httpClient<PaginatedResponse<Bill>>(`/management/bills?${params.toString()}`)
  },
}
