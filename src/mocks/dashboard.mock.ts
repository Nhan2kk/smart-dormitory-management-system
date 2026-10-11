import type {
  AdminDashboardData,
  AdminDashboardRange,
  AdminDashboardTrendPoint,
  DashboardData,
  UtilityUsagePoint,
} from '../common/types'

const createDailyHistory = (): UtilityUsagePoint[] =>
  Array.from({ length: 93 }, (_, index) => {
    const date = new Date('2026-05-02T00:00:00+07:00')
    date.setDate(date.getDate() + index)
    const weeklyWave = Math.sin((index / 7) * Math.PI * 2)
    return {
      timestamp: date.toISOString(),
      electricity: Math.round(390 + weeklyWave * 58 + ((index * 17) % 73)),
      water: Math.round(155 + weeklyWave * 21 + ((index * 11) % 34)),
    }
  })

const utilityHistory = createDailyHistory()

export const MOCK_DASHBOARD: DashboardData = {
  updatedAt: '2026-08-02T08:30:00+07:00',
  stats: [
    { id: 'students', value: 1248, badge: '+2.4%', tone: 'primary' },
    { id: 'occupancy', value: 82, badge: '+4.1%', tone: 'success' },
    { id: 'revenue', value: 1.28, badge: '+12%', tone: 'accent' },
    { id: 'incidents', value: 7, badge: 'needsAction', tone: 'danger' },
  ],
  utilityUsage: {
    day: Array.from({ length: 12 }, (_, index) => ({
      timestamp: new Date(
        `2026-08-02T${String(index * 2).padStart(2, '0')}:00:00+07:00`,
      ).toISOString(),
      electricity: 28 + ((index * 13) % 24),
      water: 10 + ((index * 7) % 13),
    })),
    week: utilityHistory.slice(-7),
    month: utilityHistory.slice(-30),
    year: Array.from({ length: 12 }, (_, index) => ({
      timestamp: new Date(2026, index, 1).toISOString(),
      electricity: 10800 + ((index * 1379) % 4200),
      water: 4200 + ((index * 683) % 1600),
    })),
    history: utilityHistory,
  },
  alerts: [
    {
      id: 'alert-water-b202',
      titleKey: 'dashboard.alerts.water',
      minutesAgo: 5,
      severity: 'danger',
      targetPath: '/ai-alerts',
    },
    {
      id: 'alert-power-floor-4',
      titleKey: 'dashboard.alerts.power',
      minutesAgo: 12,
      severity: 'warning',
      targetPath: '/ai-alerts',
    },
    {
      id: 'alert-access-building-a',
      titleKey: 'dashboard.alerts.access',
      minutesAgo: 19,
      severity: 'warning',
      targetPath: '/ai-alerts',
    },
  ],
  events: [
    {
      id: 'event-inspection',
      titleKey: 'dashboard.events.inspection',
      day: 12,
      startTime: '08:30',
      endTime: '10:00',
    },
    {
      id: 'event-payment',
      titleKey: 'dashboard.events.payment',
      day: 13,
      startTime: '13:30',
      endTime: '15:00',
    },
    {
      id: 'event-meeting',
      titleKey: 'dashboard.events.meeting',
      day: 14,
      startTime: '15:30',
      endTime: '17:00',
    },
  ],
}

const DAY_MS = 86_400_000
const pad = (value: number) => String(value).padStart(2, '0')
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const parseKey = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Dao động giả lập ổn định theo ngày để mỗi lần lọc cùng khoảng ra cùng số liệu. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

type DailyUsage = { revenue: number; electricity: number; water: number }

function dailyUsage(date: Date): DailyUsage {
  const seed = Math.floor(date.getTime() / DAY_MS)
  const weekday = date.getDay()
  const weekend = weekday === 0 || weekday === 6
  // Tiền phòng dồn vào 10 ngày đầu tháng; các ngày sau chủ yếu thu điện nước.
  const dueWindow = date.getDate() <= 10
  return {
    revenue: Math.round(
      (dueWindow ? 82_000_000 : 18_000_000) * (0.75 + noise(seed) * 0.5) * (weekend ? 0.45 : 1),
    ),
    electricity: Math.round(
      1750 + Math.sin((seed / 7) * Math.PI * 2) * 180 + noise(seed + 1) * 260,
    ),
    water: Math.round(118 + Math.sin((seed / 7) * Math.PI * 2) * 12 + noise(seed + 2) * 22),
  }
}

/** Tỷ trọng tiêu thụ theo giờ trong ngày (tổng = 1). */
const HOURLY_WEIGHTS = Array.from({ length: 24 }, (_, hour) => {
  const evening = Math.exp(-((hour - 20) ** 2) / 10)
  const morning = Math.exp(-((hour - 7) ** 2) / 4) * 0.7
  return 0.15 + evening + morning
})
const HOURLY_TOTAL = HOURLY_WEIGHTS.reduce((sum, weight) => sum + weight, 0)

function sumDays(from: Date, days: number): DailyUsage {
  const total = { revenue: 0, electricity: 0, water: 0 }
  for (let index = 0; index < days; index += 1) {
    const usage = dailyUsage(new Date(from.getFullYear(), from.getMonth(), from.getDate() + index))
    total.revenue += usage.revenue
    total.electricity += usage.electricity
    total.water += usage.water
  }
  return total
}

function buildTrend(range: AdminDashboardRange): AdminDashboardTrendPoint[] {
  const from = parseKey(range.from)
  const to = parseKey(range.to)
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1
  const previousOf = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - days)

  if (range.granularity === 'hour') {
    const today = dailyUsage(from)
    const previous = dailyUsage(previousOf(from))
    return HOURLY_WEIGHTS.map((weight, hour) => {
      const share = weight / HOURLY_TOTAL
      return {
        timestamp: `${range.from}T${pad(hour)}:00`,
        revenue: Math.round(today.revenue * share),
        electricity: Math.round(today.electricity * share),
        water: Math.round(today.water * share * 10) / 10,
        previousRevenue: Math.round(previous.revenue * share),
        previousElectricity: Math.round(previous.electricity * share),
        previousWater: Math.round(previous.water * share * 10) / 10,
      }
    })
  }

  const buckets: Array<{ start: Date; days: number }> = []
  let cursor = from
  while (cursor <= to) {
    const next =
      range.granularity === 'day'
        ? new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
        : range.granularity === 'week'
          ? new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7)
          : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    const end = next > to ? new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1) : next
    buckets.push({ start: cursor, days: Math.round((end.getTime() - cursor.getTime()) / DAY_MS) })
    cursor = next
  }

  return buckets.map(({ start, days: length }) => {
    const current = sumDays(start, length)
    const previous = sumDays(previousOf(start), length)
    return {
      timestamp: dateKey(start),
      revenue: current.revenue,
      electricity: current.electricity,
      water: current.water,
      previousRevenue: previous.revenue,
      previousElectricity: previous.electricity,
      previousWater: previous.water,
    }
  })
}

/** Dữ liệu mẫu dashboard admin theo khoảng thời gian đang lọc (thay cho API khi chưa có). */
export function createMockAdminDashboard(
  range: AdminDashboardRange,
  now = new Date(),
): AdminDashboardData {
  const trend = buildTrend(range)
  const revenue = trend.reduce((sum, point) => sum + point.revenue, 0)
  const previousRevenue = trend.reduce((sum, point) => sum + point.previousRevenue, 0)
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()

  return {
    updatedAt: now.toISOString(),
    range,
    campaign: {
      id: 'campaign-hk1-2026',
      endsAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5).toISOString(),
    },
    snapshot: {
      residents: 812,
      capacity: 900,
      vacantBeds: 76,
      maintenanceBeds: 12,
      overdueAmount: 45_600_000,
      overdueStudents: 12,
    },
    revenue,
    previousRevenue,
    utilityAvailable: true,
    trend,
    buildings: [
      { building: 'A', occupied: 221, available: 15, capacity: 240 },
      { building: 'B', occupied: 142, available: 26, capacity: 200 },
      { building: 'C', occupied: 192, available: 20, capacity: 240 },
      { building: 'D', occupied: 81, available: 12, capacity: 100 },
      { building: 'E', occupied: 176, available: 3, capacity: 180 },
    ],
    pendingTasks: [
      { id: 'roomTransfers', count: 4 },
      { id: 'roomCheckouts', count: 3 },
      { id: 'maintenance', count: 7 },
      { id: 'expiringRecords', count: 6 },
    ],
    payments: {
      paid: revenue,
      pending: Math.round(revenue * 0.16),
      overdue: Math.round(revenue * 0.07),
    },
    openIncidentCount: 9,
    incidents: [
      {
        id: 'incident-01',
        type: 'LEAK_SUSPECTED',
        severity: 'DANGER',
        roomCode: 'A2.03',
        detectedAt: minutesAgo(5),
      },
      {
        id: 'incident-02',
        type: 'OVERLOAD',
        severity: 'DANGER',
        roomCode: 'C4.11',
        detectedAt: minutesAgo(18),
      },
      {
        id: 'incident-03',
        type: 'DEVICE_OFFLINE',
        severity: 'WARNING',
        roomCode: 'B1.07',
        detectedAt: minutesAgo(42),
      },
      {
        id: 'incident-04',
        type: 'WATER_ABNORMAL_HIGH',
        severity: 'WARNING',
        roomCode: 'D3.02',
        detectedAt: minutesAgo(130),
      },
    ],
  }
}
