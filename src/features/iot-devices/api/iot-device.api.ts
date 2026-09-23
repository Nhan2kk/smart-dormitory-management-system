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
}

const MOCK_DEVICES: IotDevice[] = [
  {
    id: 'dev-1',
    deviceId: 'ESP32_IOT_01',
    name: 'Đồng hồ điện nước P.ROOM_01',
    type: 'ENERGY_WATER_METER',
    roomCode: 'ROOM_01',
    buildingCode: 'A',
    floor: 1,
    ipAddress: '192.168.1.101',
    macAddress: '24:6F:28:1A:2B:3C',
    firmwareVersion: 'v1.2.0',
    status: 'ONLINE',
    rssi: -58,
    lastPingAt: new Date(Date.now() - 5 * 60000).toISOString(),
    notes: 'Module PZEM-004T + YF-S201 hoạt động ổn định',
  },
  {
    id: 'dev-2',
    deviceId: 'ESP32_IOT_02',
    name: 'Đồng hồ điện nước P.A205',
    type: 'ENERGY_WATER_METER',
    roomCode: 'A205',
    buildingCode: 'A',
    floor: 2,
    ipAddress: '192.168.1.102',
    macAddress: '24:6F:28:4D:5E:6F',
    firmwareVersion: 'v1.2.0',
    status: 'WARNING',
    rssi: -65,
    lastPingAt: new Date(Date.now() - 12 * 60000).toISOString(),
    notes: 'Cảnh báo rò rỉ nước liên tục vào ban đêm',
  },
  {
    id: 'dev-3',
    deviceId: 'ESP32_IOT_03',
    name: 'Đồng hồ điện nước P.B102',
    type: 'ENERGY_WATER_METER',
    roomCode: 'B102',
    buildingCode: 'B',
    floor: 1,
    ipAddress: '192.168.1.103',
    macAddress: '24:6F:28:7A:8B:9C',
    firmwareVersion: 'v1.1.8',
    status: 'ONLINE',
    rssi: -52,
    lastPingAt: new Date(Date.now() - 3 * 60000).toISOString(),
    notes: 'Khu vực sóng WiFi tốt',
  },
  {
    id: 'dev-4',
    deviceId: 'ESP32_IOT_04',
    name: 'Đồng hồ điện nước P.C304',
    type: 'ENERGY_WATER_METER',
    roomCode: 'C304',
    buildingCode: 'C',
    floor: 3,
    ipAddress: '192.168.1.104',
    macAddress: '24:6F:28:AA:BB:CC',
    firmwareVersion: 'v1.2.0',
    status: 'OFFLINE',
    rssi: -85,
    lastPingAt: new Date(Date.now() - 180 * 60000).toISOString(),
    notes: 'Mất tín hiệu kết nối hơn 3 giờ',
  },
]

export const iotDeviceApi = {
  async getDevices(query: IotDeviceQuery = {}): Promise<PaginatedResponse<IotDevice>> {
    try {
      const response = await httpClient<PaginatedResponse<IotDevice>>(
        '/management/iot-devices/list',
        {
          method: 'POST',
          body: JSON.stringify(query),
        },
      )
      if (response && Array.isArray(response.content)) {
        return response
      }
    } catch {
      // Fallback
    }

    let filtered = [...MOCK_DEVICES]
    if (query.buildingCode && query.buildingCode !== 'all') {
      filtered = filtered.filter((d) => d.buildingCode === query.buildingCode)
    }
    if (query.status && query.status !== 'all') {
      filtered = filtered.filter((d) => d.status === query.status)
    }
    if (query.keyword) {
      const kw = query.keyword.toLowerCase()
      filtered = filtered.filter(
        (d) =>
          d.deviceId.toLowerCase().includes(kw) ||
          d.name.toLowerCase().includes(kw) ||
          (d.roomCode && d.roomCode.toLowerCase().includes(kw)) ||
          (d.ipAddress && d.ipAddress.toLowerCase().includes(kw)),
      )
    }

    const page = query.page ?? 0
    const size = query.size ?? 10
    const start = page * size
    const content = filtered.slice(start, start + size)

    return {
      content,
      totalElements: filtered.length,
      page,
      size,
      totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      first: page === 0,
      last: start + size >= filtered.length,
    }
  },

  async getSummary(): Promise<IotDeviceSummary> {
    try {
      return await httpClient<IotDeviceSummary>('/management/iot-devices/summary', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    } catch {
      return {
        totalDevices: MOCK_DEVICES.length,
        onlineDevices: MOCK_DEVICES.filter((d) => d.status === 'ONLINE').length,
        offlineDevices: MOCK_DEVICES.filter((d) => d.status === 'OFFLINE').length,
        warningDevices: MOCK_DEVICES.filter((d) => d.status === 'WARNING').length,
      }
    }
  },

  async getDeviceById(id: string): Promise<IotDevice> {
    try {
      return await httpClient<IotDevice>(`/management/iot-devices/${id}/detail`, {
        method: 'POST',
        body: JSON.stringify({ id }),
      })
    } catch {
      const found = MOCK_DEVICES.find((d) => d.id === id)
      if (found) return found
      throw new Error('Thiết bị không tồn tại')
    }
  },

  async createDevice(input: IotDeviceFormInput): Promise<IotDevice> {
    try {
      return await httpClient<IotDevice>('/management/iot-devices/create', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    } catch {
      const newDev: IotDevice = {
        id: `dev-${Date.now()}`,
        deviceId: input.deviceId,
        name: input.name,
        type: input.type || 'ENERGY_WATER_METER',
        roomCode: input.roomCode,
        buildingCode: input.buildingCode,
        floor: input.floor || 1,
        ipAddress: input.ipAddress,
        macAddress: input.macAddress,
        firmwareVersion: input.firmwareVersion || 'v1.2.0',
        status: input.status || 'ONLINE',
        notes: input.notes,
        lastPingAt: new Date().toISOString(),
      }
      MOCK_DEVICES.unshift(newDev)
      return newDev
    }
  },

  async updateDevice(id: string, input: IotDeviceFormInput): Promise<IotDevice> {
    try {
      return await httpClient<IotDevice>(`/management/iot-devices/${id}/update`, {
        method: 'POST',
        body: JSON.stringify(input),
      })
    } catch {
      const idx = MOCK_DEVICES.findIndex((d) => d.id === id)
      if (idx !== -1) {
        MOCK_DEVICES[idx] = {
          ...MOCK_DEVICES[idx],
          ...input,
          updatedAt: new Date().toISOString(),
        }
        return MOCK_DEVICES[idx]
      }
      throw new Error('Thiết bị không tồn tại')
    }
  },

  async deleteDevice(id: string): Promise<void> {
    try {
      await httpClient<void>(`/management/iot-devices/${id}/delete`, {
        method: 'POST',
        body: JSON.stringify({ id }),
      })
    } catch {
      const idx = MOCK_DEVICES.findIndex((d) => d.id === id)
      if (idx !== -1) {
        MOCK_DEVICES.splice(idx, 1)
      }
    }
  },

  async pingDevice(deviceId: string): Promise<IotDevice> {
    try {
      return await httpClient<IotDevice>(`/management/iot-devices/${deviceId}/ping`, {
        method: 'POST',
        body: JSON.stringify({ deviceId }),
      })
    } catch {
      const dev = MOCK_DEVICES.find((d) => d.deviceId === deviceId)
      if (dev) {
        dev.status = 'ONLINE'
        dev.lastPingAt = new Date().toISOString()
        return { ...dev }
      }
      throw new Error('Thiết bị không phản hồi')
    }
  },
}
