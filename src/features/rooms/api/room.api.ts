import { httpClient } from '../../../common/services/axios'
import { searchBody } from '../../../common/utils/search-body'
import type { PaginatedResponse } from '../../../common/types'
import type { RoomRecord, RoomResident, RoomStatus } from '../../../common/types/room.type'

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
  /** API sinh viên, chuyển phòng: chỉ lấy phòng hợp giới tính của sinh viên. */
  forTransfer?: boolean
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const roomApi = {
  deletability(id: string) {
    return httpClient<RoomDeletability>('/management/rooms/deletability', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },
  deleteBatch(ids: string[]) {
    return httpClient<{ deleted: string[]; blocked: RoomDeletability[] }>(
      '/management/rooms/delete-batch',
      { method: 'POST', body: JSON.stringify({ ids }) },
    )
  },
  async getAll(query: RoomQuery = {}): Promise<PaginatedResponse<RoomRecord>> {
    return httpClient<PaginatedResponse<RoomRecord>>('/management/rooms/searchRequest', {
      method: 'POST',
      body: searchBody(query),
    })
  },

  async getById(id: string): Promise<RoomRecord> {
    return httpClient<RoomRecord>('/management/rooms/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  /** Sinh viên đang ở phòng (giường OCCUPIED), kèm mã giường. */
  async getResidents(id: string): Promise<RoomResident[]> {
    return httpClient<RoomResident[]>('/management/rooms/residents', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async create(body: RoomCreateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>('/management/rooms', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: RoomUpdateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>('/management/rooms/update', {
      method: 'POST',
      body: JSON.stringify({ id, data: body }),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>('/management/rooms/delete', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async updateBed(roomId: string, bedId: string, body: BedUpdateBody): Promise<RoomRecord> {
    return httpClient<RoomRecord>('/management/rooms/beds/update', {
      method: 'POST',
      body: JSON.stringify({ roomId, bedId, ...body }),
    })
  },

  async getAvailableForStudent(query: RoomQuery = {}): Promise<PaginatedResponse<RoomRecord>> {
    return httpClient<PaginatedResponse<RoomRecord>>('/student/facilities/rooms/searchRequest', {
      method: 'POST',
      body: searchBody(query, 100),
    })
  },
}

export type RoomDeletability = {
  roomId: string
  deletable: boolean
  code?: string | null
  usages: { code: string; label: string; count: number }[]
}
