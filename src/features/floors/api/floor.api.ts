import { httpClient } from '../../../common/services/axios'
import { searchBody } from '../../../common/utils/search-body'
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
  name: string
  symbol?: string | null
  buildingId: string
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
  /** 'male' | 'female' | 'none' (chưa phân khu); bỏ trống = tất cả. */
  gender?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const floorApi = {
  createWithRooms(
    data: FloorCreateBody,
    rooms: { code: string; roomTypeId: string; area: number }[],
  ) {
    return httpClient<FloorRecord>('/management/floors/create-with-rooms', {
      method: 'POST',
      body: JSON.stringify({ data, rooms }),
    })
  },
  async getAll(query: FloorQuery = {}): Promise<PaginatedResponse<FloorRecord>> {
    return httpClient<PaginatedResponse<FloorRecord>>('/management/floors/searchRequest', {
      method: 'POST',
      body: searchBody(query),
    })
  },

  async getById(id: string): Promise<FloorRecord> {
    return httpClient<FloorRecord>('/management/floors/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async create(body: FloorCreateBody): Promise<FloorRecord> {
    return httpClient<FloorRecord>('/management/floors', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: FloorUpdateBody): Promise<FloorRecord> {
    return httpClient<FloorRecord>('/management/floors/update', {
      method: 'POST',
      body: JSON.stringify({ id, data: body }),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>('/management/floors/delete', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async getAvailableForStudent(query: FloorQuery = {}): Promise<PaginatedResponse<FloorRecord>> {
    return httpClient<PaginatedResponse<FloorRecord>>('/student/facilities/floors/searchRequest', {
      method: 'POST',
      body: searchBody(query, 100),
    })
  },
}
