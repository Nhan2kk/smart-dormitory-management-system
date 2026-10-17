import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SearchSelect, SearchToolbar } from '../../../common/components'
import type { ActiveFilterChip } from '../../../common/components'
import type { StudentFilters as Filters } from '../../../common/types'
import { roomApi } from '../../rooms/api/room.api'
import { currentSchoolYear, schoolYearOptions } from '../../records/utils/school-year'
import { studentApi } from '../api/student.api'
import { DEFAULT_STUDENT_FILTERS, RESIDENCY_STATUSES } from '../constants'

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
 * Lựa chọn cho dropdown "Khoa" và "Phòng", nạp một lần khi mở trang.
 * BE chưa có danh mục khoa nên lấy các khoa đang có trong hồ sơ sinh viên.
 */
function useFilterOptions() {
  const [faculties, setFaculties] = useState<string[]>([])
  const [rooms, setRooms] = useState<string[]>([])
  useEffect(() => {
    let cancelled = false
    fetchAll((page, size) =>
      studentApi.getAll({
        page,
        size,
        keyword: '',
        faculty: '',
        course: '',
        room: '',
        residencyStatus: 'all',
      }),
    )
      .then((students) => {
        if (!cancelled) setFaculties(distinctSorted(students.map((student) => student.faculty)))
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
  return { faculties, rooms }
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
  const { faculties, rooms } = useFilterOptions()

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
    ...(advanced.residencyStatus !== 'all'
      ? [
          {
            key: 'residencyStatus' as const,
            label: t(`students.residencyStatus.${advanced.residencyStatus}`),
          },
        ]
      : []),
  ]

  return (
    <SearchToolbar<AdvancedFilters>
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
              ...schoolYearOptions(currentSchoolYear()).map((value) => ({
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
          <SearchSelect
            label={t('students.fields.residencyStatus')}
            value={draft.residencyStatus}
            onChange={(value) => setField('residencyStatus', value as Filters['residencyStatus'])}
            options={[
              { value: 'all', label: t('students.filterControls.allResidencyStatuses') },
              ...RESIDENCY_STATUSES.map((value) => ({
                value,
                label: t(`students.residencyStatus.${value}`),
              })),
            ]}
          />
        </>
      )}
    />
  )
}
