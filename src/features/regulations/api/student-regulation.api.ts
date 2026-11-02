import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'

/** Văn bản nội quy đã công bố mà sinh viên được xem. */
export type StudentRegulation = {
  id: string
  title: string
  categoryName: string | null
  fileUrl: string | null
  contentType: string | null
  updatedAt: string | null
}

export const studentRegulationApi = {
  search(size: number) {
    return httpClient<PaginatedResponse<StudentRegulation>>('/student/regulations/search', {
      method: 'POST',
      body: JSON.stringify({ page: 0, size }),
    })
  },
}
