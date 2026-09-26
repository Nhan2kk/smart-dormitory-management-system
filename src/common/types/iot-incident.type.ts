export type IotIncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'
export type IotIncidentSeverity = 'INFO' | 'WARNING' | 'DANGER'
export type IotIncidentType =
  | 'WATER_LEAKAGE'
  | 'POWER_OVERLOAD'
  | 'VOLTAGE_SAG'
  | 'SENSOR_FAULT'
  | 'ABNORMAL_CONSUMPTION'
  | 'DEVICE_OFFLINE'
  | 'GENERAL_ANOMALY'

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
  createdAt: string
  updatedAt: string
}

export interface IotIncidentFilterParams {
  page?: number
  size?: number
  roomCode?: string
  status?: IotIncidentStatus | 'all'
  severity?: IotIncidentSeverity | 'all'
  dataSource?: 'REAL' | 'SIMULATED' | 'all'
}

export interface ResolveIncidentPayload {
  resolutionNote: string
}

export interface IotIncidentSummaryData {
  totalIncidents: number
  openIncidents: number
  acknowledgedIncidents: number
  resolvedIncidents: number
  criticalDangerIncidents: number
  realIncidents: number
  simulatedIncidents: number
}
