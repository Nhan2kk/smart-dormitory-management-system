import type { DashboardData, UtilityUsagePoint } from '../common/types'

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
