export type DashboardStatId = 'students' | 'occupancy' | 'revenue' | 'incidents'
export type DashboardTone = 'primary' | 'secondary' | 'success' | 'accent' | 'warning' | 'danger'
export type DashboardAlertSeverity = 'warning' | 'danger'
export type UtilityTimeRange = 'day' | 'week' | 'month' | 'year' | 'custom'

export type DashboardStat = {
  id: DashboardStatId
  value: number
  badge?: string
  tone: DashboardTone
}

export type UtilityUsagePoint = {
  timestamp: string
  electricity: number
  water: number
}

export type UtilityUsageData = {
  day: UtilityUsagePoint[]
  week: UtilityUsagePoint[]
  month: UtilityUsagePoint[]
  year: UtilityUsagePoint[]
  history: UtilityUsagePoint[]
}

export type DashboardAlert = {
  id: string
  titleKey: string
  minutesAgo: number
  severity: DashboardAlertSeverity
  targetPath: string
}

export type DashboardEvent = {
  id: string
  titleKey: string
  day: number
  startTime: string
  endTime: string
}

export type DashboardData = {
  updatedAt: string
  stats: DashboardStat[]
  utilityUsage: UtilityUsageData
  alerts: DashboardAlert[]
  events: DashboardEvent[]
}
