import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS, STUDENT_STATUS_LABELS } from '../constants'
import type { Student } from '../../../common/types'

export function StudentDetails({ student }: { student: Student }) {
  const { t, i18n } = useTranslation()
  const rows = [
    ['studentCode', student.studentCode],
    ['fullName', student.fullName],
    ['gender', t(GENDER_LABELS[student.gender])],
    ['dateOfBirth', formatDate(student.dateOfBirth, i18n.resolvedLanguage)],
    ['email', student.email],
    ['phone', student.phone],
    ['faculty', student.faculty ?? '—'],
    ['course', student.course ?? '—'],
    ['room', student.roomNumber ?? t('students.fields.unassigned')],
    ['status', t(STUDENT_STATUS_LABELS[student.status])],
    ['createdAt', formatDate(student.createdAt, i18n.resolvedLanguage)],
  ]
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows.map(([key, value]) => (
        <div key={key} className="bg-surface-muted rounded-lg p-3">
          <dt className="text-app-muted text-xs font-medium uppercase">
            {t(`students.fields.${key}`)}
          </dt>
          <dd className="text-app mt-1 font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
