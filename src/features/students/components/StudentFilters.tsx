import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SearchSelect, SearchToolbar } from '../../../common/components'
import type { ActiveFilterChip } from '../../../common/components'
import type { StudentFilters as Filters } from '../../../common/types'
import { roomApi } from '../../rooms/api/room.api'
import { currentSchoolYear } from '../../records/utils/school-year'
import { studentApi } from '../api/student.api'
import { DEFAULT_STUDENT_FILTERS } from '../constants'

type AdvancedFilters = Omit<Filters, 'keyword'>

const distinctSorted = (values: (string | null | undefined)[]) =>
  [
    ...new Set(values.map((value) => value?.trim()).filter((value): value is string => !!value)),
  ].sort((a, b) => a.localeCompare(b, 'vi'))

/** BE giới hạn size ≤ 100 nên đọc trang đầu rồi song song các trang còn lại. */
async function fetchAll<T>(
  getPage: (page: number, size: number) => Promise<{ content: T[]; totalPages: number }>,
) {
  const first = await getPage(0, 100)
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
      getPage(index + 1, 100),
    ),
  )
  return [first, ...rest].flatMap((response) => response.content)
}

/**
 * Lựa chọn cho dropdown "Khoa", "Khóa" và "Phòng", nạp một lần khi mở trang.
 * Khoa/khóa lấy đủ từ API filter-options (DISTINCT trên toàn bộ hồ sơ sinh viên);
 * khóa luôn kèm niên khóa hiện tại vì đó là bộ lọc mặc định.
 */
function useFilterOptions() {
  const [faculties, setFaculties] = useState<string[]>([])
  const [courses, setCourses] = useState<string[]>([currentSchoolYear()])
  const [rooms, setRooms] = useState<string[]>([])
  useEffect(() => {
    let cancelled = false
    studentApi
      .getFilterOptions()
      .then((options) => {
        if (cancelled) return
        setFaculties(distinctSorted(options.faculties))
        setCourses(
          [...new Set([currentSchoolYear(), ...distinctSorted(options.courses)])].sort((a, b) =>
            b.localeCompare(a),
          ),
        )
      })
      .catch(() => undefined)
    fetchAll((page, size) => roomApi.getAll({ page, size }))
      .then((list) => {
        if (!cancelled) setRooms(distinctSorted(list.map((room) => room.code)))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])
  return { faculties, courses, rooms }
}

export function StudentFilters({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const { t } = useTranslation()
  const { keyword, ...advanced } = filters
  const { faculties, courses, rooms } = useFilterOptions()

  /** Khóa = niên khóa nhập học ("2024-2025"), hiển thị theo năm nhập học: "Khóa 2024". */
  const courseLabel = (course: string) =>
    t('students.filterControls.course', { year: course.slice(0, 4) })

  const chips: ActiveFilterChip<AdvancedFilters>[] = [
    ...(['faculty', 'course', 'room'] as const)
      .filter((field) => advanced[field] !== DEFAULT_STUDENT_FILTERS[field])
      .map((field) => ({
        key: field,
        label:
          field === 'course'
            ? advanced.course
              ? courseLabel(advanced.course)
              : t('students.filterControls.allCourses')
            : `${t(`students.fields.${field}`)}: ${advanced[field]}`,
      })),
  ]

  return (
    <SearchToolbar<AdvancedFilters>
      inline
      className="border-app-border border-b p-2 md:p-3"
      keyword={keyword}
      onSearch={(value) => onChange({ ...filters, keyword: value })}
      placeholder={t('students.searchPlaceholder')}
      filters={advanced}
      defaultFilters={DEFAULT_STUDENT_FILTERS}
      hideActiveChips
      onApply={(next) => onChange({ keyword, ...next })}
      activeChips={chips}
      renderFields={(draft, setField) => (
        <>
          <SearchSelect
            label={t('students.fields.faculty')}
            value={draft.faculty}
            onChange={(value) => setField('faculty', value)}
            options={[
              { value: '', label: t('students.filterControls.allFaculties') },
              ...faculties.map((value) => ({ value, label: value })),
            ]}
          />
          <SearchSelect
            label={t('students.fields.course')}
            value={draft.course}
            onChange={(value) => setField('course', value)}
            options={[
              { value: '', label: t('students.filterControls.allCourses') },
              ...courses.map((value) => ({
                value,
                label: `${courseLabel(value)} (${value})`,
              })),
            ]}
          />
          <SearchSelect
            label={t('students.fields.room')}
            value={draft.room}
            onChange={(value) => setField('room', value)}
            options={[
              { value: '', label: t('students.filterControls.allRooms') },
              ...rooms.map((value) => ({ value, label: value })),
            ]}
          />
        </>
      )}
    />
  )
}
