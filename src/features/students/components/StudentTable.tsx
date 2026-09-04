import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS } from '../constants'
import type { Student } from '../../../common/types'

const residencyClasses: Record<string, string> = {
  resident: 'bg-success/10 text-success ring-1 ring-success/30',
  checked_out: 'bg-surface-muted text-app ring-1 ring-app-border',
  pending: 'bg-warning/10 text-warning ring-1 ring-warning/30',
}

export function StudentTable({
  students,
  isLoading,
  onView,
  startIndex = 0,
}: {
  students: Student[]
  isLoading: boolean
  onView: (student: Student) => void
  startIndex?: number
}) {
  const { t, i18n } = useTranslation()

  if (isLoading)
    return <div className="text-app-muted p-5 text-center">{t('students.loading')}</div>
  if (!students.length)
    return <div className="text-app-muted p-5 text-center">{t('students.empty')}</div>

  return (
    <div className="app-scrollbar h-full overflow-auto">
      <table className="w-full min-w-[1320px] text-left text-[13px] whitespace-nowrap">
        <thead className="sticky top-0 bg-surface-muted backdrop-blur z-10 border-b border-app-border uppercase tracking-wide text-[13px] text-app-muted font-semibold">
          <tr>
            <th className="px-5 py-3">{t('common.sequenceNumber')}</th>
            <th className="px-5 py-3">{t('students.fields.studentCode')}</th>
            <th className="px-5 py-3">{t('students.fields.student')}</th>
            <th className="px-5 py-3">{t('students.fields.gender')}</th>
            <th className="px-5 py-3">{t('students.fields.faculty')}</th>
            <th className="px-5 py-3">{t('students.fields.course')}</th>
            <th className="px-5 py-3">{t('students.fields.room')}</th>
            <th className="px-5 py-3">{t('students.fields.dateOfBirth')}</th>
            <th className="px-5 py-3">{t('students.fields.residencyStatus')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-app-border">
          {students.map((student, index) => (
            <tr
              key={student.id}
              className="hover:bg-surface-muted cursor-pointer transition"
              onClick={() => onView(student)}
            >
              <td data-column="index" className="px-5 py-4 text-center text-app-muted">
                {startIndex + index + 1}
              </td>
              <td className="px-5 py-4 font-medium text-app">{student.studentCode}</td>
              <td className="px-5 py-4">
                <div className="font-semibold text-app">{student.fullName}</div>
              </td>
              <td className="px-5 py-4 text-app">{t(GENDER_LABELS[student.gender])}</td>
              <td className="px-5 py-4 text-app">{student.faculty ?? '—'}</td>
              <td className="px-5 py-4 text-app">{student.course ?? '—'}</td>
              <td className="px-5 py-4 font-medium text-app">{student.roomNumber ?? '—'}</td>
              <td className="px-5 py-4 text-app">
                {formatDate(student.dateOfBirth, i18n.resolvedLanguage)}
              </td>
              <td data-column="status" className="px-5 py-4">
                <span
                  className={`status-badge text-[13px] ${residencyClasses[student.residencyStatus]}`}
                >
                  {t(`students.residencyStatus.${student.residencyStatus}`)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
