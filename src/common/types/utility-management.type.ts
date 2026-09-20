export type UtilityUsageStatus = 'normal' | 'high'

export type UtilityManagementRoom = {
  id: string
  room: string
  building: string
  occupants: number
  electricityKwh: number
  waterM3: number
  electricityCost: number
  waterCost: number
  status: UtilityUsageStatus
}

export type UtilityManagementMonthlyTrend = {
  month: number
  electricityKwh: number
  waterM3: number
}
