import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type { BuildingRecord } from '../../../common/types'

export interface BuildingCreateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice: number
}

export interface BuildingUpdateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice: number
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
      body: JSON.stringify({ page: 0, size: 10, ...query }),
    })
  },

  async getById(id: string): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings/detail', {
      method: 'POST', body: JSON.stringify({ id }),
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

  async remove(id: string): Promise<void> {
    return httpClient<void>('/management/buildings/delete', {
      method: 'POST', body: JSON.stringify({ id }),
    })
  },

  async getAvailableForStudent(
    query: BuildingQuery = {},
  ): Promise<PaginatedResponse<BuildingRecord>> {
    return httpClient<PaginatedResponse<BuildingRecord>>('/student/facilities/buildings/searchRequest', {
      method: 'POST',
      body: JSON.stringify({ page: 0, size: 100, ...query }),
    })
  },
}
