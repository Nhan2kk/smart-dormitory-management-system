import type { DebtReportEntry, DebtReportStatus, RevenueCategory } from '../common/types'

export const DEBT_REPORT_BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'] as const
export const DEBT_REPORT_ACADEMIC_YEARS = ['2025 - 2026', '2024 - 2025'] as const
export const DEBT_REPORT_CATEGORIES: RevenueCategory[] = [
  'room',
  'utilities',
  'services',
  'penalties',
]

const STUDENT_NAMES = [
  'Nguyễn Văn An',
  'Trần Quốc Huy',
  'Lê Thị Mai',
  'Nguyễn Văn Phúc',
  'Hoàng Minh Đức',
  'Nguyễn Thị Hương',
  'Lê Minh Quân',
  'Phạm Thảo Vy',
  'Đỗ Quang Huy',
  'Vũ Thị Mai',
  'Trần Quốc Khánh',
  'Bùi Thị Linh',
]
const CATEGORY_AMOUNT = [2_400_000, 520_000, 180_000, 120_000]
const STATUSES: DebtReportStatus[] = ['overdue', 'reminder', 'new', 'paid']

export const MOCK_DEBT_REPORT: DebtReportEntry[] = DEBT_REPORT_ACADEMIC_YEARS.flatMap(
  (academicYear, academicYearIndex) =>
    Array.from({ length: 12 }, (_, monthIndex) => monthIndex + 1).flatMap((month) =>
      Array.from({ length: 24 }, (_, index) => {
        const buildingIndex = index % DEBT_REPORT_BUILDINGS.length
        const floor = (index % 3) + 1
        const category = DEBT_REPORT_CATEGORIES[index % DEBT_REPORT_CATEGORIES.length]
        const status = STATUSES[(index + month) % STATUSES.length]
        const issuedDay = 1 + (index % 7)
        const dueDay = 18 + (index % 10)
        const datePart = (value: number) => String(value).padStart(2, '0')

        return {
          id: `debt-${academicYearIndex}-${month}-${index + 1}`,
          academicYear,
          semester: month <= 6 ? 'semester_2' : 'semester_1',
          year: 2026 - academicYearIndex,
          month,
          studentCode: `SV${String((2026 - academicYearIndex) * 1000 + index + 1).padStart(7, '0')}`,
          studentName: STUDENT_NAMES[index % STUDENT_NAMES.length],
          building: DEBT_REPORT_BUILDINGS[buildingIndex],
          room: `${String.fromCharCode(65 + buildingIndex)}${floor}0${(index % 9) + 1}`,
          category,
          amount:
            CATEGORY_AMOUNT[index % CATEGORY_AMOUNT.length] +
            month * 20_000 +
            index * 5_000 -
            academicYearIndex * 30_000,
          issuedDate: `${2026 - academicYearIndex}-${datePart(month)}-${datePart(issuedDay)}`,
          dueDate: `${2026 - academicYearIndex}-${datePart(month)}-${datePart(dueDay)}`,
          overdueDays: status === 'overdue' ? 5 + ((index * 3 + month) % 30) : 0,
          status,
        }
      }),
    ),
)
