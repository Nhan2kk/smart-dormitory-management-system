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

export type AdminDashboardKpiId =
  'residents' | 'occupancy' | 'pendingRegistrations' | 'expiringRecords' | 'electricity' | 'water'

export type AdminDashboardKpi = {
  id: AdminDashboardKpiId
  value: number
  unit?: string
  change?: number
  noteKey?: string
}

export type AdminBuildingUsage = {
  building: string
  occupancy: number
  students: number
}

export type AdminDashboardRegistration = {
  id: string
  name: string
  facultyKey: string
  time: string
  status: 'new' | 'pending' | 'rejected'
}

export type AdminDashboardExpiringRecord = {
  id: string
  room: string
  studentCount: number
  contractCode: string
  daysRemaining: number
}

export type AdminDashboardPaymentSummary = {
  paid: number
  unpaid: number
  overdue: number
}

export type AdminDashboardAlertItem = {
  id: string
  titleKey: string
  detailKey: string
  timeKey: string
  tone: 'danger' | 'warning' | 'primary' | 'success' | 'secondary'
}

export type AdminDashboardData = {
  updatedAt: string
  kpis: AdminDashboardKpi[]
  buildingUsage: AdminBuildingUsage[]
  occupancy: { occupied: number; vacant: number; transferRequests: number }
  utilityWeek: Array<{ dayKey: string; electricity: number; water: number }>
  registrations: AdminDashboardRegistration[]
  expiringRecords: AdminDashboardExpiringRecord[]
  payments: AdminDashboardPaymentSummary
  alerts: AdminDashboardAlertItem[]
}
