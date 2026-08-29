import type { AppRoutePath } from '../../common/types'

export const ROUTE_PATHS = {
  root: '/',
  login: '/login',
  dashboard: '/dashboard',
  students: '/students',
  rooms: '/facilities/rooms',
  facilities: '/facilities',
  buildings: '/facilities/buildings',
  floors: '/facilities/floors',
  assets: '/facilities/assets',
  iot: '/iot-devices',
  aiAlerts: '/ai-alerts',
  payments: '/payments',
  packages: '/packages',
  reports: '/reports',
  records: '/records',
} as const satisfies Record<string, AppRoutePath>

export const ROUTE_SEGMENTS = {
  login: 'login',
  dashboard: 'dashboard',
  students: 'students',
  rooms: 'rooms',
  facilities: 'facilities',
  buildings: 'buildings',
  floors: 'floors',
  assets: 'assets',
  iot: 'iot-devices',
  aiAlerts: 'ai-alerts',
  payments: 'payments',
  packages: 'packages',
  reports: 'reports',
  records: 'records',
} as const
