import type { OccupancyRoomType, OccupancySemester, OccupancySnapshot } from '../common/types'

export const OCCUPANCY_ACADEMIC_YEARS = ['2025 - 2026', '2024 - 2025'] as const
export const OCCUPANCY_BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'] as const
export const OCCUPANCY_ROOM_TYPES: OccupancyRoomType[] = [
  'two_bed',
  'four_bed',
  'six_bed',
  'premium',
]

const ALL_YEARS = ['2023 - 2024', ...OCCUPANCY_ACADEMIC_YEARS]
const SEMESTERS: OccupancySemester[] = ['semester_1', 'semester_2']
const BUILDING_CAPACITY = [480, 440, 400, 360]
const ROOM_TYPE_SHARE = [0.2, 0.42, 0.3, 0.08]
const BEDS_PER_ROOM = [2, 4, 6, 2]

export const MOCK_OCCUPANCY_REPORT: OccupancySnapshot[] = ALL_YEARS.flatMap(
  (academicYear, yearIndex) =>
    SEMESTERS.flatMap((semester, semesterIndex) =>
      OCCUPANCY_BUILDINGS.flatMap((building, buildingIndex) =>
        OCCUPANCY_ROOM_TYPES.flatMap((roomType, typeIndex) => {
          const totalBeds =
            Math.round(
              (BUILDING_CAPACITY[buildingIndex] * ROOM_TYPE_SHARE[typeIndex]) /
                BEDS_PER_ROOM[typeIndex],
            ) * BEDS_PER_ROOM[typeIndex]
          const totalRooms = totalBeds / BEDS_PER_ROOM[typeIndex]

          return Array.from({ length: 12 }, (_, monthIndex) => {
            const month = monthIndex + 1
            const seasonalChange = [0, 2, 4, 6, 8, 10, 9, 7, 5, 4, 6, 8][monthIndex]
            const baseRate =
              67 +
              yearIndex * 4 +
              semesterIndex * 2 +
              buildingIndex * 1.5 -
              typeIndex * 2 +
              seasonalChange
            const occupancyRate = Math.min(96, Math.max(55, baseRate))

            return {
              id: `${yearIndex}-${semesterIndex}-${buildingIndex}-${typeIndex}-${month}`,
              academicYear,
              semester,
              month,
              building,
              roomType,
              totalRooms,
              totalBeds,
              occupiedBeds: Math.round((totalBeds * occupancyRate) / 100),
            }
          })
        }),
      ),
    ),
)
