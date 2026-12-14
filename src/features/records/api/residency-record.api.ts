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
  /** Id kỳ lưu trú, lọc theo ngày hiệu lực của hồ sơ; bỏ trống = mọi kỳ. */
  stayTermId?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

/** Sinh viên đang ở cùng phòng (gồm cả chính mình). */
export interface Roommate {
  studentId: string
  studentCode: string | null
  fullName: string | null
  gender: 'male' | 'female' | 'other'
  faculty: string | null
  className: string | null
  /** Ảnh đại diện; null thì hiện chữ cái đầu của tên. */
  avatarUrl: string | null
  bedCode: string | null
  /** Là sinh viên đang đăng nhập. */
  me: boolean
  /** Là người đại diện (trưởng phòng) đóng tiền điện nước. */
  representative: boolean
}

/** Số hồ sơ theo loại với cùng bộ lọc (server: ResidencyRecordSummary). */
export interface ResidencyRecordSummary {
  all: number
  created: number
  roomTransfer: number
  checkout: number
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

  async getRoommates(): Promise<Roommate[]> {
    return httpClient<Roommate[]>('/student/residency-records/roommates', { method: 'POST' })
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

  /** Số hồ sơ theo từng loại cho các tab, một lần gọi thay cho mỗi loại một lần. */
  async summary(
    query: Pick<ResidencyRecordSearchQuery, 'keyword' | 'schoolYear' | 'stayTermId'> = {},
  ): Promise<ResidencyRecordSummary> {
    return httpClient<ResidencyRecordSummary>('/management/residency-records/summary', {
      method: 'POST',
      body: filterBody(query),
    })
  },
}
