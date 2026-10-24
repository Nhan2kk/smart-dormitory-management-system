import type { IotIncidentSeverity, IotIncidentType } from './iot-incident.type'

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

export type AdminDashboardPeriod = 'today' | 'week' | 'month' | 'semester' | 'year' | 'custom'
export type AdminDashboardGranularity = 'hour' | 'day' | 'week' | 'month'
export type AdminDashboardTrendMetric = 'revenue' | 'electricity' | 'water'

/** Khoảng thời gian đang lọc; `from`/`to` dạng `YYYY-MM-DD`, tính cả hai đầu. */
export type AdminDashboardRange = {
  period: AdminDashboardPeriod
  from: string
  to: string
  granularity: AdminDashboardGranularity
}

/** Số liệu tại thời điểm xem, không phụ thuộc bộ lọc thời gian. */
export type AdminDashboardSnapshot = {
  residents: number
  capacity: number
  vacantBeds: number
  maintenanceBeds: number
  overdueAmount: number
  overdueStudents: number
}

/**
 * Một mốc trên biểu đồ xu hướng; `previous*` là mốc tương ứng của kỳ trước.
 * Điện nước là `null` khi IoT service không phản hồi.
 */
export type AdminDashboardTrendPoint = {
  timestamp: string
  revenue: number
  electricity: number | null
  water: number | null
  previousRevenue: number
  previousElectricity: number | null
  previousWater: number | null
}

export type AdminDashboardBuilding = {
  building: string
  occupied: number
  /**
   * Giường trống (AVAILABLE). Sức chứa còn gồm giường bảo trì và đang giữ chỗ, nên
   * `capacity - occupied` không phải số chỗ trống. Có thể thiếu khi BE chưa cập nhật.
   */
  available?: number
  capacity: number
}

export type AdminDashboardPendingTaskId =
  'roomTransfers' | 'roomCheckouts' | 'maintenance' | 'expiringRecords'

export type AdminDashboardPendingTask = {
  id: AdminDashboardPendingTaskId
  count: number
}

export type AdminDashboardPayments = {
  paid: number
  pending: number
  overdue: number
}

export type AdminDashboardIncident = {
  id: string
  type: IotIncidentType
  severity: IotIncidentSeverity
  roomCode: string
  detectedAt: string
}

export type AdminDashboardCampaign = {
  id: string
  name?: string
  endsAt: string
}

/** Cảnh báo kỳ lưu trú cố định trên bảng điều khiển. */
export type AdminDashboardTermAlerts = {
  endingWithoutNextCampaign: Array<{
    campaignId: string
    code: string
    name: string
    /** yyyy-MM-dd */
    stayEndDate: string
    daysLeft: number
  }>
  uninspectedTermEndCount: number
  overdueTermEndCount: number
}

export type AdminDashboardData = {
  updatedAt: string
  range: AdminDashboardRange
  campaign: AdminDashboardCampaign | null
  snapshot: AdminDashboardSnapshot
  revenue: number
  previousRevenue: number
  /** false khi không lấy được số liệu điện nước từ IoT service. */
  utilityAvailable: boolean
  trend: AdminDashboardTrendPoint[]
  buildings: AdminDashboardBuilding[]
  pendingTasks: AdminDashboardPendingTask[]
  payments: AdminDashboardPayments
  openIncidentCount: number
  incidents: AdminDashboardIncident[]
  termAlerts?: AdminDashboardTermAlerts | null
}

/** Response của `POST /management/dashboard/overview`. */
export type AdminDashboardApiResponse = Omit<AdminDashboardData, 'updatedAt' | 'range'> & {
  generatedAt: string
  from: string
  to: string
  granularity: AdminDashboardGranularity
}
