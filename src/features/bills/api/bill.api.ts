import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type {
  Bill,
  BillPaymentQr,
  BillPaymentStatus,
  PaginatedResponse,
} from '../../../common/types'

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

  /** Lấy QR SePay còn hạn hoặc tạo QR mới (15 phút) để trả hoá đơn. */
  async initPayment(id: string): Promise<BillPaymentQr> {
    return httpClient<BillPaymentQr>(`/student/bills/${encodeURIComponent(id)}/payment-init`, {
      method: 'POST',
    })
  },

  async getPaymentStatus(id: string): Promise<BillPaymentStatus> {
    return httpClient<BillPaymentStatus>(
      `/student/bills/${encodeURIComponent(id)}/payment-status`,
      {
        method: 'POST',
      },
    )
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
