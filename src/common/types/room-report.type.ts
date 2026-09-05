import type { OccupancyRoomType, OccupancySemester } from './occupancy-report.type'

export type RoomReportStatus = 'occupied' | 'vacant' | 'maintenance'

export interface RoomReportEntry {
  id: string
  academicYear: string
  semester: OccupancySemester
  building: string
  floor: number
  room: string
  roomType: OccupancyRoomType
  capacity: number
  occupants: number
  status: RoomReportStatus
}
