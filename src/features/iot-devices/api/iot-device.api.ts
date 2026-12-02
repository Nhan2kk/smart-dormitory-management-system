import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type {
  IotDevice,
  IotDeviceFormInput,
  IotDeviceSummary,
} from '../../../common/types/iot-device.type'

export interface IotDeviceQuery {
  page?: number
  size?: number
  keyword?: string
  buildingCode?: string
  status?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const iotDeviceApi = {
  async getDevices(query: IotDeviceQuery = {}): Promise<PaginatedResponse<IotDevice>> {
    const payload = {
      page: query.page ?? 0,
      size: query.size ?? 10,
      keyword: query.keyword || undefined,
      buildingCode:
        query.buildingCode && query.buildingCode !== 'all' ? query.buildingCode : undefined,
      status: query.status && query.status !== 'all' ? query.status : undefined,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    }

    const response = await httpClient<PaginatedResponse<IotDevice>>(
      '/management/iot-devices/list',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    )

    return {
      content: response.content || [],
      totalElements: response.totalElements ?? 0,
      page: response.page ?? 0,
      size: response.size ?? 10,
      totalPages: response.totalPages ?? 1,
      first: response.first ?? true,
      last: response.last ?? true,
    }
  },

  async getSummary(): Promise<IotDeviceSummary> {
    return httpClient<IotDeviceSummary>('/management/iot-devices/summary', {
      method: 'POST',
      body: JSON.stringify({}),
    })
  },

  async getDeviceById(id: string): Promise<IotDevice> {
    return httpClient<IotDevice>(`/management/iot-devices/${id}/detail`, {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async createDevice(input: IotDeviceFormInput): Promise<IotDevice> {
    return httpClient<IotDevice>('/management/iot-devices/create', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  async updateDevice(id: string, input: IotDeviceFormInput): Promise<IotDevice> {
    return httpClient<IotDevice>(`/management/iot-devices/${id}/update`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  async deleteDevice(id: string): Promise<void> {
    await httpClient<void>(`/management/iot-devices/${id}/delete`, {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async pingDevice(deviceId: string): Promise<IotDevice> {
    return httpClient<IotDevice>(`/management/iot-devices/${deviceId}/ping`, {
      method: 'POST',
      body: JSON.stringify({ deviceId }),
    })
  },
}
