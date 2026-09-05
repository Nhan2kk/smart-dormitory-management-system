export type OccupancySemester = 'semester_1' | 'semester_2'

export type OccupancyRoomType = 'two_bed' | 'four_bed' | 'six_bed' | 'premium'

export interface OccupancySnapshot {
  id: string
  academicYear: string
  semester: OccupancySemester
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
  previousRate: number
}
