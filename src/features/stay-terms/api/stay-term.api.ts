import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, StayTerm, StayTermType } from '../../../common/types'

/** Tạo/sửa kỳ lưu trú; name để trống thì hệ thống tự đặt theo loại kỳ và năm học. */
export type StayTermSaveBody = {
  academicYear: string
  termType: StayTermType
  name?: string
  startDate: string
  endDate: string
  description?: string
  version?: number
}

export type StayTermSearch = {
  page: number
  size: number
  keyword?: string
  academicYear?: string
  status?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

const path = '/management/stay-terms'

export const stayTermApi = {
  async search(query: StayTermSearch) {
    return httpClient<PaginatedResponse<StayTerm>>(`${path}/search`, {
      method: 'POST',
      body: JSON.stringify(query),
    })
  },
  /** Mọi kỳ, mới nhất trước (ô chọn kỳ của form đợt đăng ký). */
  async all() {
    const result = await stayTermApi.search({
      page: 0,
      size: 100,
      sortBy: 'startDate',
      sortDirection: 'desc',
    })
    return result.content
  },
  async detail(id: string) {
    return httpClient<StayTerm>(`${path}/detail`, { method: 'POST', body: JSON.stringify({ id }) })
  },
  async create(body: StayTermSaveBody) {
    return httpClient<StayTerm>(path, { method: 'POST', body: JSON.stringify(body) })
  },
  async update(id: string, body: StayTermSaveBody) {
    return httpClient<StayTerm>(`${path}/${id}/update`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
  async remove(id: string) {
    return httpClient<void>(`${path}/delete`, { method: 'POST', body: JSON.stringify({ id }) })
  },
}
