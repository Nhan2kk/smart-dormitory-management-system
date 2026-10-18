import { httpClient } from '../../../common/services/axios'
import { searchBody } from '../../../common/utils/search-body'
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
  code: string
  name: string
  type: string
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
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const assetApi = {
  async getAll(query: AssetQuery = {}): Promise<PaginatedResponse<AssetRecord>> {
    return httpClient<PaginatedResponse<AssetRecord>>('/management/assets/searchRequest', {
      method: 'POST',
      body: searchBody(query),
    })
  },

  async getById(id: string): Promise<AssetRecord> {
    return httpClient<AssetRecord>('/management/assets/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async create(body: AssetCreateBody): Promise<AssetRecord> {
    return httpClient<AssetRecord>('/management/assets', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async update(id: string, body: AssetUpdateBody): Promise<AssetRecord> {
    return httpClient<AssetRecord>('/management/assets/update', {
      method: 'POST',
      body: JSON.stringify({ id, data: body }),
    })
  },

  async remove(id: string): Promise<void> {
    return httpClient<void>('/management/assets/delete', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async getMaintenanceHistory(id: string): Promise<MaintenanceHistoryItem[]> {
    return httpClient<MaintenanceHistoryItem[]>(
      '/management/assets/maintenance-history/searchRequest',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
    )
  },

  async addMaintenanceHistory(
    id: string,
    body: MaintenanceCreateBody,
  ): Promise<MaintenanceHistoryItem> {
    return httpClient<MaintenanceHistoryItem>('/management/assets/maintenance-history/create', {
      method: 'POST',
      body: JSON.stringify({ id, data: body }),
    })
  },
}
