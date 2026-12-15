import { httpClient } from '../../../common/services/axios'
import { searchBody } from '../../../common/utils/search-body'
import type { PaginatedResponse } from '../../../common/types'
import type { BuildingRecord } from '../../../common/types'

/** 'male' | 'female' = cả tòa (mọi tầng) dành cho nam/nữ; 'by_floor' = phân khu theo từng tầng. */
export type BuildingGenderValue = 'male' | 'female' | 'by_floor'

/** Phân khu của 1 tầng: 'none' = không phân khu. */
export type FloorGenderValue = 'male' | 'female' | 'none'

/** Giới tính của tầng trong một kỳ: 'default' = theo giới tính hiện tại của tầng. */
export type TermFloorGenderValue = FloorGenderValue | 'default'

export interface TermGenderStayTerm {
  id: string
  code: string
  name: string
  startDate: string
  endDate: string
}

export interface TermFloorGenders {
  stayTermId: string
  stayTermName: string
  startDate: string
  endDate: string
  /** Kỳ đã bắt đầu: không chỉnh theo kỳ được nữa. */
  started: boolean
  buildingId: string
  buildingName: string
  floors: {
    floorId: string
    floorName: string
    /** Giới tính hiện tại của tầng. */
    defaultGender: 'male' | 'female' | null
    /** Giới tính đặt riêng cho kỳ; null = theo hiện tại. */
    termGender: FloorGenderValue | null
    /** Giới tính áp dụng trong kỳ. */
    gender: 'male' | 'female' | null
    /** Số đơn đang giữ chỗ của kỳ trên tầng. */
    registrations: number
  }[]
}

export interface BuildingCreateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice: number
  gender?: BuildingGenderValue
}

export interface BuildingUpdateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice: number
  /** Bỏ trống = giữ nguyên. */
  gender?: BuildingGenderValue
}

export interface BuildingQuery {
  page?: number
  size?: number
  keyword?: string
  status?: 'active' | 'inactive' | ''
  /** API sinh viên: đợt đang đăng ký — giới tính tòa trả về theo kỳ lưu trú của đợt. */
  campaignId?: string | null
  /** API sinh viên, chuyển phòng: chỉ lấy tòa có phòng hợp giới tính của sinh viên. */
  forTransfer?: boolean
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const buildingApi = {
  async getAll(query: BuildingQuery = {}): Promise<PaginatedResponse<BuildingRecord>> {
    return httpClient<PaginatedResponse<BuildingRecord>>('/management/buildings/searchRequest', {
      method: 'POST',
      body: searchBody(query),
    })
  },

  async getById(id: string): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async create(body: BuildingCreateBody): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: BuildingUpdateBody): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings/update', {
      method: 'POST',
      body: JSON.stringify({ id, data: body }),
    })
  },

  /** Phân khu giới tính từng tầng của tòa (chỉ chỉnh ở quản lý tòa); BE đồng bộ lại giới tính cấp tòa. */
  async updateFloorGenders(
    buildingId: string,
    floors: { floorId: string; gender: FloorGenderValue }[],
  ): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings/floor-genders', {
      method: 'POST',
      body: JSON.stringify({ buildingId, floors }),
    })
  },

  /** Kỳ lưu trú chưa bắt đầu, để đặt giới tính theo kỳ. */
  async getTermGenderStayTerms(): Promise<TermGenderStayTerm[]> {
    return httpClient<TermGenderStayTerm[]>('/management/buildings/term-floor-genders/terms', {
      method: 'POST',
    })
  },

  /** Giới tính các tầng của tòa trong một kỳ lưu trú. */
  async getTermFloorGenders(stayTermId: string, buildingId: string): Promise<TermFloorGenders> {
    return httpClient<TermFloorGenders>('/management/buildings/term-floor-genders', {
      method: 'POST',
      body: JSON.stringify({ stayTermId, buildingId }),
    })
  },

  /** Đặt giới tính các tầng của tòa cho kỳ chưa bắt đầu ('default' = theo giới tính hiện tại của tầng). */
  async updateTermFloorGenders(
    stayTermId: string,
    buildingId: string,
    floors: { floorId: string; gender: TermFloorGenderValue }[],
  ): Promise<TermFloorGenders> {
    return httpClient<TermFloorGenders>('/management/buildings/term-floor-genders/update', {
      method: 'POST',
      body: JSON.stringify({ stayTermId, buildingId, floors }),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>('/management/buildings/delete', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async getAvailableForStudent(
    query: BuildingQuery = {},
  ): Promise<PaginatedResponse<BuildingRecord>> {
    return httpClient<PaginatedResponse<BuildingRecord>>(
      '/student/facilities/buildings/searchRequest',
      {
        method: 'POST',
        body: searchBody(query, 100),
      },
    )
  },
}
