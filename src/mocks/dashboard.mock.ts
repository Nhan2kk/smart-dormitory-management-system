import type { AdminDashboardData, DashboardData, UtilityUsagePoint } from '../common/types'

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

export const MOCK_ADMIN_DASHBOARD: AdminDashboardData = {
  updatedAt: '2026-08-30T09:30:00+07:00',
  kpis: [
    { id: 'residents', value: 2456, change: 2.1 },
    { id: 'occupancy', value: 76.8, change: 2.1 },
    { id: 'pendingRegistrations', value: 18, noteKey: 'newApplications' },
    { id: 'expiringRecords', value: 15, noteKey: 'withinThirtyDays' },
    { id: 'electricity', value: 12480, unit: 'kWh', change: -4.2 },
    { id: 'water', value: 1860, unit: 'm³', change: 2.3 },
  ],
  buildingUsage: [
    { building: 'A', occupancy: 68, students: 170 },
    { building: 'C', occupancy: 79, students: 335 },
    { building: 'B', occupancy: 60, students: 140 },
    { building: 'E', occupancy: 98, students: 400 },
    { building: 'D', occupancy: 50, students: 260 },
  ],
  occupancy: { occupied: 2456, vacant: 742, transferRequests: 12 },
  utilityWeek: [
    { dayKey: 'tue', electricity: 7200, water: 1100 },
    { dayKey: 'wed', electricity: 14200, water: 1650 },
    { dayKey: 'thu', electricity: 7800, water: 1220 },
    { dayKey: 'fri', electricity: 16800, water: 2200 },
    { dayKey: 'sat', electricity: 12600, water: 1640 },
    { dayKey: 'sun', electricity: 10800, water: 900 },
    { dayKey: 'mon', electricity: 15100, water: 1450 },
  ],
  registrations: [
    { id: 'reg-01', name: 'Trần Thị Mai', facultyKey: 'it', time: '08:30', status: 'new' },
    {
      id: 'reg-02',
      name: 'Lê Văn Hùng',
      facultyKey: 'electrical',
      time: '08:15',
      status: 'pending',
    },
    {
      id: 'reg-03',
      name: 'Phạm Quang Minh',
      facultyKey: 'mechanical',
      time: '07:50',
      status: 'new',
    },
  ],
  expiringRecords: [
    {
      id: 'record-01',
      room: 'A2.05',
      studentCount: 4,
      contractCode: 'HD2023-A2.05',
      daysRemaining: 15,
    },
    {
      id: 'record-02',
      room: 'B1.12',
      studentCount: 6,
      contractCode: 'HD2023-B1.12',
      daysRemaining: 22,
    },
    {
      id: 'record-03',
      room: 'C3.08',
      studentCount: 4,
      contractCode: 'HD2023-C3.08',
      daysRemaining: 28,
    },
  ],
  payments: { paid: 125_000_000, unpaid: 18_500_000, overdue: 5_200_000 },
  alerts: [
    {
      id: 'alert-01',
      titleKey: 'overduePayment',
      detailKey: 'twentyThreeStudents',
      timeKey: 'tenMinutes',
      tone: 'danger',
    },
    {
      id: 'alert-02',
      titleKey: 'recordsExpiring',
      detailKey: 'fifteenRecords',
      timeKey: 'twentyFiveMinutes',
      tone: 'warning',
    },
    {
      id: 'alert-03',
      titleKey: 'abnormalWater',
      detailKey: 'buildingBFloor3',
      timeKey: 'oneHour',
      tone: 'primary',
    },
    {
      id: 'alert-04',
      titleKey: 'iotDisconnected',
      detailKey: 'roomA207',
      timeKey: 'twoHours',
      tone: 'secondary',
    },
  ],
}
