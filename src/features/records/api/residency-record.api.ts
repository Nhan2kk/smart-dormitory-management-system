import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type { PaginatedResponse, ResidencyRecordResponse } from '../../../common/types'

export interface ResidencyRecordSearchQuery {
  page?: number
  size?: number
  studentId?: string
  /** Tìm theo mã sinh viên hoặc họ tên. */
  keyword?: string
  recordType?: string
  /** Niên khóa (khóa nhập học của sinh viên) dạng "2023-2024"; bỏ trống = mọi niên khóa. */
  schoolYear?: string
}

export const residencyRecordApi = {
  async getMine(): Promise<ResidencyRecordResponse | null> {
    try {
      return await httpClient<ResidencyRecordResponse>('/student/residency-records', {
        method: 'POST',
      })
    } catch (error) {
      if (isNotFoundError(error)) return null
      throw error
    }
  },

  async search(
    query: ResidencyRecordSearchQuery = {},
  ): Promise<PaginatedResponse<ResidencyRecordResponse>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.studentId) params.set('studentId', query.studentId)
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.recordType) params.set('recordType', query.recordType)
    if (query.schoolYear) params.set('schoolYear', query.schoolYear)
    return httpClient<PaginatedResponse<ResidencyRecordResponse>>(
      `/management/residency-records?${params.toString()}`,
    )
  },
}
