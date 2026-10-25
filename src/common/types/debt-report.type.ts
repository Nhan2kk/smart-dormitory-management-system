import type { OccupancySemester } from './occupancy-report.type'
import type { RevenueCategory } from './revenue-report.type'

export type DebtReportStatus = 'overdue' | 'reminder' | 'new' | 'paid'

/** Một khoản phải thu, xếp theo tháng phát sinh. Ngày ở dạng ISO. */
export interface DebtReportEntry {
  id: string
  academicYear: string
  semester: OccupancySemester
  year: number
  month: number
  studentCode: string
  studentName: string
  building: string
  room: string
  category: RevenueCategory
  amount: number
  issuedDate: string
  dueDate: string | null
  overdueDays: number
  status: DebtReportStatus
}

export interface DebtReportData {
  academicYear: string
  academicYears: string[]
  rows: DebtReportEntry[]
}
