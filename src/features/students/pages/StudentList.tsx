import { Download, Plus, Upload, X, Users, User, UserCheck } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { Button, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { StudentDetails } from '../components/StudentDetails'
import { StudentFilters } from '../components/StudentFilters'
import { StudentTable } from '../components/StudentTable'
import { GENDER_LABELS } from '../constants'
import { useStudents, useStudentStats } from '../hooks/useStudents'

import type {
  DataTableSort,
  Student,
  StudentFilters as Filters,
  StudentPanel,
} from '../../../common/types'

export function StudentList() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const importInputRef = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState<Filters>({
    keyword: '',
    faculty: '',
    course: '',
    room: '',
    residencyStatus: 'all',
  })
  const [panel, setPanel] = useState<StudentPanel>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)

  const query = useMemo(
    () => ({
      page: currentPage - 1,
      size: pageSize,
      keyword: filters.keyword,
      faculty: filters.faculty,
      course: filters.course,
      room: filters.room,
      residencyStatus: filters.residencyStatus,
      sortBy: sort?.key ?? null,
      sortDirection: sort?.order ?? null,
    }),
    [
      currentPage,
      pageSize,
      filters.keyword,
      filters.faculty,
      filters.course,
      filters.room,
      filters.residencyStatus,
      sort,
    ],
  )

  const { students, totalElements, totalPages, isLoading, error } = useStudents(query)

  const stats = useStudentStats()

  const safePage = Math.min(currentPage, Math.max(1, totalPages))

  const totalStats = stats.totalStudents
  const maleCount = stats.maleCount
  const femaleCount = stats.femaleCount

  const malePercentage = totalStats ? Math.round((maleCount / totalStats) * 100) : 0
  const femalePercentage = totalStats ? Math.round((femaleCount / totalStats) * 100) : 0

  const handleExport = (items: Student[]) => {
    const escapeCsv = (value: string | null | undefined) =>
      `"${String(value ?? '').replaceAll('"', '""')}"`
    const rows = items.map((student) =>
      [
        student.studentCode,
        student.fullName,
        t(GENDER_LABELS[student.gender]),
        student.faculty,
        student.course,
        student.roomNumber,
        student.dateOfBirth,
        t(`students.residencyStatus.${student.residencyStatus}`),
      ]
        .map(escapeCsv)
        .join(','),
    )
    const headings = [
      t('students.fields.studentCode'),
      t('students.fields.student'),
      t('students.fields.gender'),
      t('students.fields.faculty'),
      t('students.fields.course'),
      t('students.fields.room'),
      t('students.fields.dateOfBirth'),
      t('students.fields.residencyStatus'),
    ]
      .map(escapeCsv)
      .join(',')
    const blob = new Blob([`\ufeff${headings}\n${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'danh-sach-sinh-vien.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify(t('students.exportSuccess'), 'success')
  }

  return (
    <section className="flex min-h-full w-full flex-col md:h-full md:min-h-0 md:overflow-hidden">
      <div className="mb-3 flex shrink-0 flex-col gap-3 md:mb-2 md:gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-app text-[22px] font-semibold tracking-tight">
            {t('students.title')}
          </h1>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <PermissionGate permission={PERMISSIONS.STUDENT_UPDATE}>
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) notify(t('students.importSuccess', { file: file.name }), 'success')
                    event.target.value = ''
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => importInputRef.current?.click()}
                >
                  <span className="flex items-center gap-2">
                    <Upload size={16} /> {t('students.import')}
                  </span>
                </Button>
              </>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.STUDENT_EXPORT}>
              <Button type="button" variant="secondary" onClick={() => handleExport(students)}>
                <span className="flex items-center gap-2">
                  <Download size={16} /> {t('students.export')}
                </span>
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.STUDENT_UPDATE}>
              <Button type="button" onClick={() => notify(t('students.addMockNotice'))}>
                <span className="flex items-center gap-2">
                  <Plus size={16} /> {t('students.add')}
                </span>
              </Button>
            </PermissionGate>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4">
          <div className="bg-surface border-app-border col-span-2 flex items-center gap-3 rounded-xl border p-2 shadow-sm md:col-span-1 md:gap-4 md:p-5">
            <div className="bg-primary/10 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl md:h-12 md:w-12">
              <Users size={20} />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                {t('students.totalStudents')}
              </div>
              <div className="text-[22px] font-semibold text-app mt-1">{totalStats}</div>
            </div>
          </div>

          <div className="bg-surface border-app-border flex min-w-0 items-center gap-2 rounded-xl border p-2 shadow-sm md:gap-4 md:p-5">
            <div className="bg-primary/10 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl md:h-12 md:w-12">
              <User size={20} />
            </div>
            <div className="flex-1">
              <div className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                {t('students.gender.male')}
              </div>
              <div className="flex items-end gap-2 mt-1">
                <div className="text-[22px] font-semibold text-app">{maleCount}</div>
                <div className="text-[13px] font-medium text-primary mb-1">{malePercentage}%</div>
              </div>
            </div>
          </div>

          <div className="bg-surface border-app-border flex min-w-0 items-center gap-2 rounded-xl border p-2 shadow-sm md:gap-4 md:p-5">
            <div className="bg-danger/10 text-danger flex h-9 w-9 shrink-0 items-center justify-center rounded-xl md:h-12 md:w-12">
              <UserCheck size={20} />
            </div>
            <div className="flex-1">
              <div className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                {t('students.gender.female')}
              </div>
              <div className="flex items-end gap-2 mt-1">
                <div className="text-[22px] font-semibold text-app">{femaleCount}</div>
                <div className="text-[13px] font-medium text-danger mb-1">{femalePercentage}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface border-app-border flex flex-none flex-col overflow-visible rounded-xl border shadow-sm md:min-h-0 md:flex-1 md:overflow-hidden">
        <StudentFilters
          filters={filters}
          onChange={(nextFilters) => {
            setFilters(nextFilters)
            setCurrentPage(1)
          }}
        />

        {error ? (
          <div className="text-danger p-5 text-center">{t(error)}</div>
        ) : (
          <div className="flex flex-none flex-col overflow-visible md:min-h-0 md:flex-1 md:overflow-hidden">
            <StudentTable
              students={students}
              isLoading={isLoading}
              currentPage={safePage}
              pageSize={pageSize}
              totalItems={totalElements}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setCurrentPage(1)
              }}
              sort={sort}
              onSortChange={(nextSort) => {
                setSort(nextSort)
                setCurrentPage(1)
              }}
              layoutScope={user?.id ?? ''}
              onView={(student) => setPanel({ mode: 'view', student })}
            />
          </div>
        )}
      </div>

      {panel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4"
          onMouseDown={() => setPanel(null)}
        >
          <div
            className="bg-surface w-full max-w-2xl overflow-hidden rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border px-5 py-4 shrink-0">
              <h2 className="text-[18px] font-semibold text-app">Chi tiết sinh viên</h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <StudentDetails student={panel.student} />
            </div>

            <div className="border-t border-app-border bg-surface-muted px-5 py-4 shrink-0 flex justify-end">
              <button
                onClick={() => setPanel(null)}
                className="rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
