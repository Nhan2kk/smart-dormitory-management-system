import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, Student } from '../../../common/types'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS } from '../constants'

const residencyClasses: Record<string, string> = {
  resident: 'bg-success/10 text-success ring-1 ring-success/30',
  checked_out: 'bg-surface-muted text-app ring-1 ring-app-border',
  pending: 'bg-warning/10 text-warning ring-1 ring-warning/30',
}

type StudentTableProps = {
  students: Student[]
  isLoading: boolean
  onView: (student: Student) => void
  currentPage: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export function StudentTable({
  students,
  isLoading,
  onView,
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: StudentTableProps) {
  const { t, i18n } = useTranslation()
  const startIndex = (currentPage - 1) * pageSize
  const columns: DataTableColumn<Student>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      width: 72,
      align: 'center',
      dataColumn: 'index',
      render: (_student, index) => startIndex + index + 1,
    },
    {
      key: 'studentCode',
      header: t('students.fields.studentCode'),
      minWidth: 150,
      align: 'center',
      cellClassName: 'font-medium text-app',
      render: (student) => student.studentCode,
    },
    {
      key: 'student',
      header: t('students.fields.student'),
      minWidth: 190,
      cellClassName: 'font-semibold text-app',
      render: (student) => student.fullName,
    },
    {
      key: 'gender',
      header: t('students.fields.gender'),
      minWidth: 100,
      align: 'center',
      render: (student) => t(GENDER_LABELS[student.gender]),
    },
    {
      key: 'faculty',
      header: t('students.fields.faculty'),
      minWidth: 210,
      render: (student) => student.faculty ?? '—',
    },
    {
      key: 'course',
      header: t('students.fields.course'),
      minWidth: 110,
      align: 'center',
      render: (student) => student.course ?? '—',
    },
    {
      key: 'room',
      header: t('students.fields.room'),
      minWidth: 110,
      align: 'center',
      cellClassName: 'font-medium text-app',
      render: (student) => student.roomNumber ?? '—',
    },
    {
      key: 'dateOfBirth',
      header: t('students.fields.dateOfBirth'),
      minWidth: 140,
      align: 'center',
      render: (student) => formatDate(student.dateOfBirth, i18n.resolvedLanguage),
    },
    {
      key: 'residencyStatus',
      header: t('students.fields.residencyStatus'),
      minWidth: 160,
      align: 'center',
      dataColumn: 'status',
      render: (student) => (
        <span className={`status-badge ${residencyClasses[student.residencyStatus]}`}>
          {t(`students.residencyStatus.${student.residencyStatus}`)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      rows={students}
      columns={columns}
      getRowKey={(student) => student.id}
      isLoading={isLoading}
      loadingContent={t('students.loading')}
      emptyContent={t('students.empty')}
      minWidth={1320}
      onRowClick={onView}
      pagination={{
        currentPage,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
      }}
    />
  )
}
