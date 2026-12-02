export type IotIncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'
export type IotIncidentSeverity = 'INFO' | 'WARNING' | 'DANGER'
export type IotIncidentType =
  | 'NORMAL'
  | 'OVERLOAD'
  | 'VOLTAGE_DROP'
  | 'VOLTAGE_SPIKE'
  | 'ELECTRICITY_ABNORMAL_HIGH'
  | 'LEAK_SUSPECTED'
  | 'WATER_ABNORMAL_HIGH'
  | 'SENSOR_ERROR'
  | 'DEVICE_OFFLINE'
  | 'UNKNOWN_ANOMALY'

export interface IotIncident {
  id: string
  eventId: string
  deviceId: string
  roomCode: string
  roomId?: string
  dataSource: 'REAL' | 'SIMULATED'
  type: IotIncidentType
  severity: IotIncidentSeverity
  riskScore: number
  ruleRisk?: number
  mlElectricRisk?: number
  mlWaterRisk?: number
  status: IotIncidentStatus
  firstDetectedAt: string
  lastDetectedAt: string
  occurrenceCount: number
  readingIds: string[]
  reasons: string[]
  modelVersion?: string
  notificationStatus?: string
  acknowledgedBy?: string
  acknowledgedAt?: string
  resolvedBy?: string
  resolvedAt?: string
  resolutionNote?: string
  verdict?: IotIncidentVerdict
  verdictBy?: string
  verdictAt?: string
  createdAt: string
  updatedAt: string
}

export interface IotIncidentFilterParams {
  page?: number
  size?: number
  roomCode?: string
  status?: IotIncidentStatus | 'all'
  severity?: IotIncidentSeverity | 'all'
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

/** Kết luận khi đóng sự cố; dùng để đo độ chính xác thực tế và để model AI học lại. */
export type IotIncidentVerdict = 'TRUE_INCIDENT' | 'FALSE_ALARM' | 'UNKNOWN'

export interface ResolveIncidentPayload {
  resolutionNote: string
  verdict: IotIncidentVerdict
}

export interface IotIncidentSummaryData {
  totalIncidents: number
  openIncidents: number
  acknowledgedIncidents: number
  resolvedIncidents: number
  criticalDangerIncidents: number
}
