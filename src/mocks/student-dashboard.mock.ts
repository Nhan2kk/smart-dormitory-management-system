import type {
  StudentDashboardPayment,
  StudentDashboardProfile,
  StudentDashboardResidence,
  StudentDashboardSummary,
  StudentDashboardUsage,
} from '../common/types'

export const MOCK_STUDENT_DASHBOARD_PROFILE: StudentDashboardProfile = {
  studentCode: 'SV2026001',
  faculty: 'informationTechnology',
  major: 'softwareEngineering',
  academicYear: '2026–2027',
  email: 'minhanh.sv001@example.com',
  phone: '0901 234 567',
}

export const MOCK_STUDENT_DASHBOARD_RESIDENCE: StudentDashboardResidence = {
  room: 'A101',
  bed: 'A101-01',
  roomType: 'roomEight',
  building: 'A',
  checkInDate: '2025-03-10',
  expiryDate: '2026-03-10',
  remainingDays: 38,
}

export const MOCK_STUDENT_DASHBOARD_USAGE: StudentDashboardUsage[] = [
  { day: 'mon', electricity: 13, water: 0.5 },
  { day: 'tue', electricity: 16, water: 0.7 },
  { day: 'wed', electricity: 14, water: 0.55 },
  { day: 'thu', electricity: 19, water: 0.8 },
  { day: 'fri', electricity: 17, water: 0.65 },
  { day: 'sat', electricity: 22, water: 0.9 },
  { day: 'sun', electricity: 19, water: 0.4 },
]

export const MOCK_STUDENT_DASHBOARD_SUMMARY: StudentDashboardSummary = {
  temperature: 32,
  weatherKey: 'sunnyEastWind',
  unreadNotifications: 5,
  electricity: 120,
  water: 4.5,
}

export const MOCK_STUDENT_DASHBOARD_PAYMENTS: StudentDashboardPayment[] = [
  { labelKey: 'roomFee', amount: 1_800_000 },
  { labelKey: 'serviceFee', amount: 1_000_000 },
]
