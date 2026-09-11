import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type { FloorRecord } from '../../../common/types'

export interface FloorCreateBody {
  name: string
  symbol?: string | null
  buildingId: string
  status?: 'active' | 'empty' | 'maintenance' | 'disabled'
  template?: string | null
  baseRoomPrice?: number | null
}

export interface FloorUpdateBody {
  name?: string
  symbol?: string | null
  buildingId?: string
  status?: 'active' | 'empty' | 'maintenance' | 'disabled'
  template?: string | null
  baseRoomPrice?: number | null
}

export interface FloorQuery {
  page?: number
  size?: number
  keyword?: string
  buildingId?: string
  status?: string
}

export const floorApi = {
  async getAll(query: FloorQuery = {}): Promise<PaginatedResponse<FloorRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.buildingId) params.set('buildingId', query.buildingId)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<FloorRecord>>(`/management/floors?${params.toString()}`)
  },

  async getById(id: string): Promise<FloorRecord> {
    return httpClient<FloorRecord>(`/management/floors/${id}`)
  },

  async create(body: FloorCreateBody): Promise<FloorRecord> {
    return httpClient<FloorRecord>('/management/floors', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: FloorUpdateBody): Promise<FloorRecord> {
    return httpClient<FloorRecord>(`/management/floors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>(`/management/floors/${id}`, { method: 'DELETE' })
  },

  async getAvailableForStudent(query: FloorQuery = {}): Promise<PaginatedResponse<FloorRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.buildingId) params.set('buildingId', query.buildingId)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<FloorRecord>>(
      `/student/facilities/floors?${params.toString()}`,
    )
  },
}
