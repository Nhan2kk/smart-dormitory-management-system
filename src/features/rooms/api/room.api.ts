import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type { RoomRecord, RoomStatus } from '../../../common/types/room.type'

export interface RoomCreateBody {
  code: string
  buildingId: string
  floorId: string
  type?: string | null
  area?: number | null
  capacity: number
  hasBunkBeds: boolean
  status?: RoomStatus
  price?: number | null
  notes?: string | null
}

export interface RoomUpdateBody {
  code?: string
  type?: string | null
  area?: number | null
  capacity?: number
  hasBunkBeds?: boolean
  status?: RoomStatus
  price?: number | null
  notes?: string | null
}

export interface BedUpdateBody {
  status: 'available' | 'occupied' | 'maintenance'
  studentId?: string | null
}

export interface RoomQuery {
  page?: number
  size?: number
  keyword?: string
  buildingId?: string
  floorId?: string
  status?: RoomStatus | ''
}

export const roomApi = {
  async getAll(query: RoomQuery = {}): Promise<PaginatedResponse<RoomRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.buildingId) params.set('buildingId', query.buildingId)
    if (query.floorId) params.set('floorId', query.floorId)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<RoomRecord>>(`/rooms?${params.toString()}`)
  },

  async getById(id: string): Promise<RoomRecord> {
    return httpClient<RoomRecord>(`/rooms/${id}`)
  },

  async create(body: RoomCreateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>('/rooms', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: RoomUpdateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>(`/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>(`/rooms/${id}`, { method: 'DELETE' })
  },

  async updateBed(roomId: string, bedId: string, body: BedUpdateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>(`/rooms/${roomId}/beds/${bedId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },
}
