export type IotDeviceStatus = 'ONLINE' | 'OFFLINE' | 'WARNING'

export type IotDevice = {
  id: string
  deviceId: string
  name: string
  type: string
  roomId?: string | null
  roomCode?: string | null
  buildingCode?: string | null
  floor?: number | null
  ipAddress?: string | null
  macAddress?: string | null
  firmwareVersion?: string | null
  status: IotDeviceStatus
  lastPingAt?: string | null
  rssi?: number | null
  notes?: string | null
  createdAt?: string
  updatedAt?: string
}

export type IotDeviceSummary = {
  totalDevices: number
  onlineDevices: number
  offlineDevices: number
  warningDevices: number
}

export type IotDeviceFormInput = {
  deviceId: string
  name: string
  type?: string
  roomId?: string
  roomCode?: string
  buildingCode?: string
  floor?: number
  ipAddress?: string
  macAddress?: string
  firmwareVersion?: string
  status?: IotDeviceStatus
  notes?: string
}
