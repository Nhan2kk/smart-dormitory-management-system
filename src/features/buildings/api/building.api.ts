import { httpClient } from '../../../common/services/axios'
import { searchBody } from '../../../common/utils/search-body'
import type { PaginatedResponse } from '../../../common/types'
import type { BuildingRecord } from '../../../common/types'

/** 'male' | 'female' = cả tòa (mọi tầng) dành cho nam/nữ; 'by_floor' = phân khu theo từng tầng. */
export type BuildingGenderValue = 'male' | 'female' | 'by_floor'

/** Phân khu của 1 tầng: 'none' = không phân khu. */
export type FloorGenderValue = 'male' | 'female' | 'none'

export interface BuildingCreateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice?: number | null
  gender?: BuildingGenderValue
}

export interface BuildingUpdateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice?: number | null
  /** Bỏ trống = giữ nguyên. */
  gender?: BuildingGenderValue
}

export interface BuildingQuery {
  page?: number
  size?: number
  keyword?: string
  status?: 'active' | 'inactive' | ''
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
