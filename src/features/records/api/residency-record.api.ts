import { httpClient } from '../../../common/services/axios'
import { filterBody } from '../../../common/utils/search-body'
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
    return httpClient<PaginatedResponse<ResidencyRecordResponse>>(
      '/management/residency-records/search',
      {
        method: 'POST',
        body: filterBody(query),
      },
    )
  },
}
