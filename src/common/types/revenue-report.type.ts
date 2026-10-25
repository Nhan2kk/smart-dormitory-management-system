import type { OccupancySemester } from './occupancy-report.type'

export type RevenueCategory = 'room' | 'utilities' | 'services' | 'penalties'

/** Một khoản đã thu, xếp theo tháng thanh toán. */
export interface RevenueSnapshot {
  id: string
  academicYear: string
  semester: OccupancySemester
  year: number
  month: number
  building: string
  room: string
  category: RevenueCategory
  amount: number
}

export interface RevenueReportData {
  academicYear: string
  previousAcademicYear: string
  academicYears: string[]
  rows: RevenueSnapshot[]
  previousRows: RevenueSnapshot[]
}
