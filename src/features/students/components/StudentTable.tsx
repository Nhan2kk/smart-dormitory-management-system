import { Eye, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS, STUDENT_STATUS_LABELS } from '../constants'
import type { StudentTableProps } from '../../../common/types'
const statusClasses = {
  active: 'soft-success',
  reserved: 'soft-warning',
  inactive: 'bg-surface-muted text-app-muted',
}

export function StudentTable({ students, isLoading, onView, onEdit, onDelete }: StudentTableProps) {
  const { t, i18n } = useTranslation()
  if (isLoading)
    return <div className="text-app-muted p-5 text-center">{t('students.loading')}</div>
  if (!students.length)
    return <div className="text-app-muted p-5 text-center">{t('students.empty')}</div>
  const headers = ['student', 'gender', 'facultyCourse', 'room', 'dateOfBirth', 'status', 'actions']
  return (
    <div className="app-scrollbar h-full overflow-auto">
      <table className="w-full min-w-[960px] text-left text-sm">
        <thead className="table-head text-app-muted sticky top-0 z-[1] text-xs uppercase tracking-wide">
          <tr>
            {headers.map((key) => (
              <th key={key} className="px-5 py-3">
                {t(`students.fields.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-app-border divide-y">
          {students.map((student) => (
            <tr key={student.id} className="interactive-muted transition">
              <td className="px-5 py-4">
                <button
                  type="button"
                  onClick={() => onView(student)}
                  className="text-primary font-semibold hover:underline"
                >
                  {student.fullName}
                </button>
                <div className="text-app-muted text-xs">
                  {student.studentCode} · {student.email}
                </div>
              </td>
              <td className="px-5 py-4">{t(GENDER_LABELS[student.gender])}</td>
              <td className="px-5 py-4">
                {student.faculty ?? '—'}
                <div className="text-app-muted text-xs">{student.course ?? '—'}</div>
              </td>
              <td className="px-5 py-4 font-medium">{student.roomNumber ?? '—'}</td>
              <td className="px-5 py-4">
                {formatDate(student.dateOfBirth, i18n.resolvedLanguage)}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses[student.status]}`}
                >
                  {t(STUDENT_STATUS_LABELS[student.status])}
                </span>
              </td>
              <td className="px-5 py-4">
                <div className="flex gap-1">
                  <button
                    title={t('common.view')}
                    className="text-app-muted interactive-muted rounded-lg p-2"
                    onClick={() => onView(student)}
                  >
                    <Eye size={17} />
                  </button>
                  <button
                    title={t('common.edit')}
                    className="text-primary interactive-muted rounded-lg p-2"
                    onClick={() => onEdit(student)}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    title={t('common.delete')}
                    className="text-danger interactive-muted rounded-lg p-2"
                    onClick={() => onDelete(student)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
