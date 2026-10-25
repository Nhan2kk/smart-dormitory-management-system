export type OccupancySemester = 'semester_1' | 'semester_2'

/** Loại phòng là chuỗi tự do do BQL nhập khi tạo phòng. */
export type OccupancyRoomType = string

/** Công suất theo tòa nhà và loại phòng tại cuối một tháng của năm học. */
export interface OccupancySnapshot {
  id: string
  academicYear: string
  semester: OccupancySemester
  year: number
  month: number
  building: string
  roomType: OccupancyRoomType
  totalRooms: number
  totalBeds: number
  occupiedBeds: number
}

export interface OccupancyBuildingSummary {
  building: string
  totalRooms: number
  totalBeds: number
  occupiedBeds: number
  vacantBeds: number
  occupancyRate: number
  /** Tỷ lệ cùng tháng năm học trước; null khi năm học trước chưa có dữ liệu. */
  previousRate: number | null
}

export interface OccupancyReportData {
  academicYear: string
  previousAcademicYear: string
  academicYears: string[]
  rows: OccupancySnapshot[]
  previousRows: OccupancySnapshot[]
}
