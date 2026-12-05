/** Loại kỳ lưu trú trong một năm học. */
export type StayTermType = 'FULL_YEAR' | 'SEMESTER_1' | 'SEMESTER_2' | 'SUMMER'

/** Trạng thái kỳ theo ngày hiện tại. */
export type StayTermPhase = 'UPCOMING' | 'IN_TERM' | 'ENDED'

/** Kỳ lưu trú: các kỳ không trùng, không cắt nhau; một kỳ có nhiều đợt đăng ký. Ngày dạng yyyy-MM-dd. */
export type StayTerm = {
  id: string
  code: string
  name: string
  /** Năm học "yyyy-yyyy". */
  academicYear: string
  termType: StayTermType
  startDate: string
  endDate: string
  /** Số tháng của kỳ theo quy tắc 15 ngày. */
  months: number
  status: StayTermPhase
  campaignCount: number
  description: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
  version: number
}
