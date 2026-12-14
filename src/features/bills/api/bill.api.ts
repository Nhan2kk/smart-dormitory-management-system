import { httpClient } from '../../../common/services/axios'
import { filterBody } from '../../../common/utils/search-body'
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
  /** Id kỳ lưu trú, lọc theo ngày tạo hóa đơn; bỏ trống = mọi kỳ. */
  stayTermId?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const billApi = {
  async getMine(page = 0, size = 10, status?: string): Promise<PaginatedResponse<Bill>> {
    return httpClient<PaginatedResponse<Bill>>('/student/bills/search', {
      method: 'POST',
      body: filterBody({ page, size, status }),
    })
  },

  async getById(id: string): Promise<Bill | null> {
    try {
      return await httpClient<Bill>('/student/bills/detail', {
        method: 'POST',
        body: JSON.stringify({ id }),
      })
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
    return httpClient<PaginatedResponse<Bill>>('/management/bills/search', {
      method: 'POST',
      body: filterBody(query),
    })
  },
}
