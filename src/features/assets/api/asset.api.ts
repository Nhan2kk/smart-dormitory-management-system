import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type { AssetRecord, AssetCondition, AssetStatus } from '../../../common/types/asset.type'

export interface MaintenanceHistoryItem {
  id: string
  assetId: string
  maintenanceDate: string
  description: string
  cost?: number | null
  performedBy?: string | null
  createdAt: string
}

export interface AssetCreateBody {
  code: string
  name: string
  type: string
  buildingId?: string | null
  floorId?: string | null
  roomId?: string | null
  condition: AssetCondition
  status: AssetStatus
  inUseDate?: string | null
  notes?: string | null
}

export interface AssetUpdateBody {
  name?: string
  type?: string
  buildingId?: string | null
  floorId?: string | null
  roomId?: string | null
  condition?: AssetCondition
  status?: AssetStatus
  inUseDate?: string | null
  notes?: string | null
}

export interface MaintenanceCreateBody {
  maintenanceDate: string
  description: string
  cost?: number | null
  performedBy?: string | null
}

export interface AssetQuery {
  page?: number
  size?: number
  keyword?: string
  buildingId?: string
  floorId?: string
  roomId?: string
  type?: string
  condition?: AssetCondition | ''
  status?: AssetStatus | ''
}

export const assetApi = {
  async getAll(query: AssetQuery = {}): Promise<PaginatedResponse<AssetRecord>> {
    const params = new URLSearchParams()
    if (query.page !== undefined) params.set('page', String(query.page))
    if (query.size !== undefined) params.set('size', String(query.size))
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.buildingId) params.set('buildingId', query.buildingId)
    if (query.floorId) params.set('floorId', query.floorId)
    if (query.roomId) params.set('roomId', query.roomId)
    if (query.type) params.set('type', query.type)
    if (query.condition) params.set('condition', query.condition)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<AssetRecord>>(`/management/assets?${params.toString()}`)
  },

  async getById(id: string): Promise<AssetRecord> {
    return httpClient<AssetRecord>(`/management/assets/${id}`)
  },

  async create(body: AssetCreateBody): Promise<AssetRecord> {
    return httpClient<AssetRecord>('/management/assets', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: AssetUpdateBody): Promise<AssetRecord> {
    return httpClient<AssetRecord>(`/management/assets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>(`/management/assets/${id}`, { method: 'DELETE' })
  },

  async getMaintenanceHistory(id: string): Promise<MaintenanceHistoryItem[]> {
    return httpClient<MaintenanceHistoryItem[]>(`/management/assets/${id}/maintenance-history`)
  },

  async addMaintenanceHistory(
    id: string,
    body: MaintenanceCreateBody,
  ): Promise<MaintenanceHistoryItem> {
    return httpClient<MaintenanceHistoryItem>(`/management/assets/${id}/maintenance-history`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
}
