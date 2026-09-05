import type { RevenueCategory } from './revenue-report.type'

export type DebtReportStatus = 'overdue' | 'reminder' | 'new' | 'paid'

export interface DebtReportEntry {
  id: string
  academicYear: string
  semester: 'semester_1' | 'semester_2'
  year: number
  month: number
  studentCode: string
  studentName: string
  building: string
  room: string
  category: RevenueCategory
  amount: number
  issuedDate: string
  dueDate: string
  overdueDays: number
  status: DebtReportStatus
}
