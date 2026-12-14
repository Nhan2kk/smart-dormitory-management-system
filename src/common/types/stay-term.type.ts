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

/** Một kỳ trong ô lọc kỳ lưu trú của các màn quản lý. Ngày dạng yyyy-MM-dd. */
export type StayTermFilterTerm = Pick<
  StayTerm,
  'id' | 'code' | 'name' | 'startDate' | 'endDate' | 'status'
>

/** Giá trị cho ô lọc kỳ lưu trú dùng chung. */
export type StayTermFilterOptions = {
  /** Các kỳ, mới nhất trước. */
  terms: StayTermFilterTerm[]
  /** Kỳ chọn sẵn: kỳ đang diễn ra, không có thì kỳ đã kết thúc gần nhất; null khi chưa có kỳ nào. */
  defaultStayTerm: string | null
}
