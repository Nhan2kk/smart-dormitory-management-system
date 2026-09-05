import type { OccupancyRoomType, OccupancySemester, RoomReportEntry } from '../common/types'

export const ROOM_REPORT_ACADEMIC_YEARS = ['2025 - 2026', '2024 - 2025'] as const
export const ROOM_REPORT_BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'] as const
export const ROOM_REPORT_FLOORS = [1, 2, 3, 4, 5] as const
export const ROOM_REPORT_TYPES: OccupancyRoomType[] = ['two_bed', 'four_bed', 'six_bed', 'premium']

const SEMESTERS: OccupancySemester[] = ['semester_1', 'semester_2']
const CAPACITY_BY_TYPE: Record<OccupancyRoomType, number> = {
  two_bed: 2,
  four_bed: 4,
  six_bed: 6,
  premium: 2,
}

export const MOCK_ROOM_REPORT: RoomReportEntry[] = ROOM_REPORT_ACADEMIC_YEARS.flatMap(
  (academicYear, academicYearIndex) =>
    SEMESTERS.flatMap((semester, semesterIndex) =>
      ROOM_REPORT_BUILDINGS.flatMap((building, buildingIndex) =>
        ROOM_REPORT_FLOORS.flatMap((floor) =>
          Array.from({ length: 16 }, (_, roomIndex) => {
            const roomType = ROOM_REPORT_TYPES[(roomIndex + floor) % ROOM_REPORT_TYPES.length]
            const capacity = CAPACITY_BY_TYPE[roomType]
            const isMaintenance = (roomIndex + floor * 3 + buildingIndex * 5) % 31 === 0
            const rawOccupants =
              (roomIndex * 3 + floor + buildingIndex + semesterIndex + academicYearIndex) %
              (capacity + 1)
            const occupants = isMaintenance ? 0 : rawOccupants

            return {
              id: `${academicYearIndex}-${semesterIndex}-${buildingIndex}-${floor}-${roomIndex}`,
              academicYear,
              semester,
              building,
              floor,
              room: `${String.fromCharCode(65 + buildingIndex)}${floor}${String(roomIndex + 1).padStart(2, '0')}`,
              roomType,
              capacity,
              occupants,
              status: isMaintenance ? 'maintenance' : occupants > 0 ? 'occupied' : 'vacant',
            }
          }),
        ),
      ),
    ),
)
