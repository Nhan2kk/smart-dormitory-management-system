import type { OccupancyRoomType, OccupancySemester } from './occupancy-report.type'

export type RoomReportStatus = 'occupied' | 'vacant' | 'maintenance'

export interface RoomMonthlyOccupants {
  year: number
  month: number
  occupants: number
}

/** Tình trạng một phòng ở cuối học kỳ (hoặc hiện tại nếu học kỳ đang diễn ra). */
export interface RoomReportEntry {
  id: string
  academicYear: string
  semester: OccupancySemester
  building: string
  floor: string
  room: string
  roomType: OccupancyRoomType
  capacity: number
  occupants: number
  status: RoomReportStatus
  monthly: RoomMonthlyOccupants[]
}

export interface RoomReportData {
  academicYear: string
  academicYears: string[]
  rows: RoomReportEntry[]
}
