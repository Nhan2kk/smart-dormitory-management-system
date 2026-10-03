export type UtilityUsageStatus = 'normal' | 'high' | 'anomaly'

export type UtilityManagementRoom = {
  id: string
  room: string
  building: string
  occupants: number
  electricityKwh: number
  waterM3: number
  electricityCost: number | null
  waterCost: number | null
  priceStatus?: string
  status: UtilityUsageStatus
  startElectricityKwh?: number
  endElectricityKwh?: number
  startWaterM3?: number
  endWaterM3?: number
  floor?: number
  hasAnomaly?: boolean
  anomalyDescription?: string | null
  lastReportedAt?: string
}

export type UtilityManagementMonthlyTrend = {
  month: number
  electricityKwh: number
  waterM3: number
}

export type UtilityManagementSummaryData = {
  totalElectricityKwh: number
  totalWaterM3: number
  totalCost: number
  occupiedRooms: number
  totalRooms: number
  anomalyRoomsCount: number
  activeDevicesCount: number
}

export type UtilityManagementAnalyticsData = {
  trends: UtilityManagementMonthlyTrend[]
  byBuilding: {
    building: string
    electricityKwh: number
    waterM3: number
    percentage: number
  }[]
  topRooms: {
    roomCode: string
    buildingCode: string
    electricityKwh: number
    waterM3: number
  }[]
}

export type RoomTelemetryDetail = {
  roomCode: string
  buildingCode: string
  floor: number
  occupantsCount: number
  lastReportedAt: string
  currentVoltageV: number
  currentCurrentA: number
  currentPowerW: number
  currentEnergyKwh: number
  currentFlowRateLpm: number
  currentTotalLiters: number
  hasAnomaly: boolean
  anomalyDescriptions: string[]
  electricityHourly?: {
    recordedAt: string
    metrics?: {
      consumptionKwh: number
      avgPowerW: number
      avgVoltageV: number
      maxCurrentA: number
    }
    aiLabel?: {
      status: string
      note: string
    }
  }[]
  waterHourly?: {
    recordedAt: string
    metrics?: {
      consumptionM3: number
      consumptionLiters: number
      avgFlowRateLpm: number
      activeMinutes: number
    }
    aiLabel?: {
      status: string
      note: string
    }
  }[]
}
