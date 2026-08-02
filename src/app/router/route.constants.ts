import type { AppRoutePath } from '../../common/types'

export const ROUTE_PATHS = {
  root: '/',
  dashboard: '/dashboard',
  students: '/students',
  rooms: '/rooms',
  iot: '/iot-devices',
  aiAlerts: '/ai-alerts',
  payments: '/payments',
  packages: '/packages',
  reports: '/reports',
} as const satisfies Record<string, AppRoutePath>

export const ROUTE_SEGMENTS = {
  dashboard: 'dashboard',
  students: 'students',
  rooms: 'rooms',
  iot: 'iot-devices',
  aiAlerts: 'ai-alerts',
  payments: 'payments',
  packages: 'packages',
  reports: 'reports',
} as const
