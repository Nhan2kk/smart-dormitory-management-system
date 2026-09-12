import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type { BuildingRecord } from '../../../common/types'

export interface BuildingCreateBody {
  name: string
  status?: 'active' | 'inactive'
  baseRoomPrice: number
}

export interface BuildingUpdateBody {
  name?: string
  status?: 'active' | 'inactive'
  baseRoomPrice?: number
}

export interface BuildingQuery {
  page?: number
  size?: number
  keyword?: string
  status?: 'active' | 'inactive' | ''
}

export const buildingApi = {
  async getAll(query: BuildingQuery = {}): Promise<PaginatedResponse<BuildingRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<BuildingRecord>>(
      `/management/buildings?${params.toString()}`,
    )
  },

  async getById(id: string): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>(`/management/buildings/${id}`)
  },

  async create(body: BuildingCreateBody): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>('/management/buildings', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: BuildingUpdateBody): Promise<BuildingRecord> {
    return httpClient<BuildingRecord>(`/management/buildings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>(`/management/buildings/${id}`, { method: 'DELETE' })
  },

  async getAvailableForStudent(
    query: BuildingQuery = {},
  ): Promise<PaginatedResponse<BuildingRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<BuildingRecord>>(
      `/student/facilities/buildings?${params.toString()}`,
    )
  },
}
