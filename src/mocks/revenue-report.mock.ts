import type { RevenueCategory, RevenueSnapshot } from '../common/types'

export const REVENUE_ACADEMIC_YEARS = ['2025 - 2026', '2024 - 2025'] as const
export const REVENUE_BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'] as const
export const REVENUE_CATEGORIES: RevenueCategory[] = ['room', 'utilities', 'services', 'penalties']

const CATEGORY_BASE = [6_000_000, 840_000, 240_000, 75_000]

const ALL_REVENUE_ACADEMIC_YEARS = [...REVENUE_ACADEMIC_YEARS, '2023 - 2024']

export const MOCK_REVENUE_REPORT: RevenueSnapshot[] = ALL_REVENUE_ACADEMIC_YEARS.flatMap(
  (academicYear, academicYearIndex) =>
    (['semester_1', 'semester_2'] as const).flatMap((semester, semesterIndex) =>
      Array.from({ length: 12 }, (_, monthIndex) => monthIndex + 1).flatMap((month) =>
        REVENUE_BUILDINGS.flatMap((building, buildingIndex) =>
          Array.from({ length: 10 }, (_, roomIndex) => {
            const floor = (roomIndex % 3) + 1
            const room = `${String.fromCharCode(65 + buildingIndex)}${floor}0${(roomIndex % 9) + 1}`

            return REVENUE_CATEGORIES.map((category, categoryIndex) => ({
              id: `${academicYearIndex}-${semesterIndex}-${month}-${buildingIndex}-${roomIndex}-${category}`,
              academicYear,
              semester,
              year: 2026 - academicYearIndex,
              month,
              building,
              room,
              category,
              amount: Math.round(
                CATEGORY_BASE[categoryIndex] *
                  (0.86 + academicYearIndex * -0.05 + semesterIndex * 0.03 + month * 0.012) *
                  (1 - buildingIndex * 0.08 + roomIndex * 0.008),
              ),
            }))
          }).flat(),
        ),
      ),
    ),
)
