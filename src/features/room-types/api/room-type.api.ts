import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'

export type RoomType = {
  id: string
  code: string
  name: string
  capacity: number
  hasBunkBeds: boolean
  monthlyPrice: number
  description: string | null
  status: 'ACTIVE' | 'INACTIVE'
  roomCount: number
  occupiedBeds: number
}
export type RoomTypeRequest = Omit<RoomType, 'id' | 'roomCount' | 'occupiedBeds'>
export type PriceRequest = {
  roomTypeId: string
  newPrice: number
  effectiveFrom: string
  reason: string
}
export type PricePreview = {
  affectedRooms: number
  occupiedRooms: number
  pendingRegistrations: number
  pendingTransferRequests: number
  oldPrice: number
  newPrice: number
}
export type PriceHistory = PriceRequest & {
  id: string
  roomTypeName: string
  oldPrice: number
  status: 'SCHEDULED' | 'APPLIED' | 'CANCELLED'
  affectedRooms: number | null
  changedBy: string
  createdAt: string
  appliedAt: string | null
}
export type RoomTypeStatistics = {
  total: number
  minPrice: number | null
  maxPrice: number | null
  pending: number
}

class RoomTypeApi {
  private post<T>(path: string, body: unknown): Promise<T> {
    return httpClient<T>(`/management/room-types${path}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }
  search(query: { page?: number; size?: number; keyword?: string; status?: string } = {}) {
    return this.post<PaginatedResponse<RoomType>>('/search', { page: 0, size: 100, ...query })
  }
  statistics() {
    return this.post<RoomTypeStatistics>('/statistics', {})
  }
  create(data: RoomTypeRequest) {
    return this.post<RoomType>('/create', data)
  }
  update(id: string, data: RoomTypeRequest) {
    return this.post<RoomType>('/update', { id, data })
  }
  remove(id: string) {
    return this.post<void>('/delete', { id })
  }
  preview(data: PriceRequest) {
    return this.post<PricePreview>('/price/preview', data)
  }
  price(data: PriceRequest) {
    return this.post<PriceHistory>('/price/change', data)
  }
  history(page = 0) {
    return this.post<PaginatedResponse<PriceHistory>>('/price/history/search', { page, size: 20 })
  }
  cancel(id: string) {
    return this.post<PriceHistory>('/price/cancel', { id })
  }
}
export const roomTypeApi = new RoomTypeApi()
