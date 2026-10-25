import type { TFunction } from 'i18next'
import type { OccupancySemester, UtilityRoomReading } from '../../common/types'

export const electricityUsage = (row: UtilityRoomReading) => row.electricityKwh
export const waterUsage = (row: UtilityRoomReading) => row.waterM3
export const totalCost = (row: UtilityRoomReading) => row.amount

/** Phần trăm thay đổi điện tiêu thụ so với kỳ liền trước của phòng; null khi không so sánh được. */
export const electricityChange = (row: UtilityRoomReading) => {
  const previous = row.previousPeriodElectricityKwh
  if (previous === null || previous === 0) return null
  return Number((((row.electricityKwh - previous) / previous) * 100).toFixed(1))
}

const SEMESTER_MONTHS: Record<OccupancySemester, number[]> = {
  semester_1: [8, 9, 10, 11, 12],
  semester_2: [1, 2, 3, 4, 5, 6, 7],
}
export const SEMESTERS: OccupancySemester[] = ['semester_1', 'semester_2']

/** Các tháng của học kỳ theo thứ tự thời gian: HK1 tháng 8–12, HK2 tháng 1–7 năm sau. */
export const semesterMonths = (semester: string) =>
  SEMESTER_MONTHS[semester as OccupancySemester] ?? SEMESTER_MONTHS.semester_1

/** Học kỳ đang diễn ra theo tháng hiện tại. */
export const currentSemester = (): OccupancySemester =>
  new Date().getMonth() + 1 >= 8 ? 'semester_1' : 'semester_2'

/** Các tháng của học kỳ nằm trong khoảng [from, to] (theo thứ tự trong học kỳ). */
export const monthsInRange = (semester: string, from: number, to: number) => {
  const months = semesterMonths(semester)
  const start = Math.max(0, months.indexOf(from))
  const end = months.indexOf(to) < 0 ? months.length - 1 : months.indexOf(to)
  return months.slice(Math.min(start, end), Math.max(start, end) + 1)
}

/** Nhãn loại phòng: dùng bản dịch nếu có (vd. two_bed), ngược lại hiển thị nguyên văn. */
export const roomTypeLabel = (t: TFunction, value: string) =>
  value ? t(`occupancyReport.roomTypes.${value}`, { defaultValue: value }) : '—'

/** Tòa nhà / tầng / loại phòng duy nhất, sắp xếp tự nhiên. */
export const uniqueValues = (values: string[]) =>
  Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  )
