import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'

/** Văn bản nội quy đã công bố mà sinh viên được xem. */
export type StudentRegulation = {
  id: string
  title: string
  categoryName: string | null
  fileUrl: string | null
  originalFilename?: string | null
  contentType: string | null
  updatedAt: string | null
}

/** Danh mục nội quy dùng để lọc văn bản. */
export type StudentRegulationCategory = {
  id: string
  name: string
  displayOrder: number
  /** Số văn bản đã công bố trong danh mục. */
  documentCount: number
}

/** Danh mục kèm tổng số văn bản đã công bố. */
export type StudentRegulationCategories = {
  total: number
  categories: StudentRegulationCategory[]
}

/** Thứ tự: mới cập nhật, cũ nhất, tên A–Z. */
export type StudentRegulationSort = 'newest' | 'oldest' | 'title'

/** Bộ lọc tìm văn bản nội quy của sinh viên; page bắt đầu từ 0. */
export type StudentRegulationQuery = {
  page?: number
  size: number
  keyword?: string
  categoryId?: string
  sort?: StudentRegulationSort
}

export const studentRegulationApi = {
  search({ page = 0, size, keyword, categoryId, sort }: StudentRegulationQuery) {
    return httpClient<PaginatedResponse<StudentRegulation>>('/student/regulations/search', {
      method: 'POST',
      body: JSON.stringify({
        page,
        size,
        keyword: keyword?.trim() || undefined,
        categoryId: categoryId || undefined,
        sort,
      }),
    })
  },
  categories() {
    return httpClient<StudentRegulationCategories>('/student/regulations/categories/search', {
      method: 'POST',
    })
  },
}
