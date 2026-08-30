import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS } from '../constants'
import type { Student } from '../../../common/types'

const RESIDENCY_STATUS_LABELS: Record<string, string> = {
  resident: 'Đang lưu trú',
  checked_out: 'Đã trả phòng',
  pending: 'Chờ xét duyệt trả phòng',
}

const residencyClasses: Record<string, string> = {
  resident: 'bg-success/10 text-success ring-1 ring-success/30',
  checked_out: 'bg-surface-muted text-app ring-1 ring-app-border',
  pending: 'bg-warning/10 text-warning ring-1 ring-warning/30',
}

export function StudentTable({
  students,
  isLoading,
  onView,
}: {
  students: Student[]
  isLoading: boolean
  onView: (student: Student) => void
}) {
  const { t, i18n } = useTranslation()

  if (isLoading)
    return <div className="text-app-muted p-5 text-center">{t('students.loading')}</div>
  if (!students.length)
    return <div className="text-app-muted p-5 text-center">{t('students.empty')}</div>

  return (
    <div className="app-scrollbar h-full overflow-auto">
      <table className="w-full min-w-[1000px] text-left text-[13px] whitespace-nowrap">
        <thead className="sticky top-0 bg-surface-muted backdrop-blur z-10 border-b border-app-border uppercase tracking-wide text-[13px] text-app-muted font-semibold">
          <tr>
            <th className="px-5 py-3">Sinh viên</th>
            <th className="px-5 py-3">Giới tính</th>
            <th className="px-5 py-3">Khoa / Khóa</th>
            <th className="px-5 py-3">Phòng ở</th>
            <th className="px-5 py-3">Ngày sinh</th>
            <th className="px-5 py-3">Trạng thái lưu trú</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-app-border">
          {students.map((student) => (
            <tr
              key={student.id}
              className="hover:bg-surface-muted cursor-pointer transition"
              onClick={() => onView(student)}
            >
              <td className="px-5 py-4">
                <div className="font-semibold text-app">{student.fullName}</div>
                <div className="text-app-muted text-[13px] mt-0.5">MSSV: {student.studentCode}</div>
              </td>
              <td className="px-5 py-4 text-app">{t(GENDER_LABELS[student.gender])}</td>
              <td className="px-5 py-4">
                <div className="text-app">{student.faculty ?? '—'}</div>
                <div className="text-app-muted text-[13px] mt-0.5">{student.course ?? '—'}</div>
              </td>
              <td className="px-5 py-4 font-medium text-app">{student.roomNumber ?? '—'}</td>
              <td className="px-5 py-4 text-app">
                {formatDate(student.dateOfBirth, i18n.resolvedLanguage)}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`rounded-lg px-2.5 py-1 text-[13px] font-medium ${residencyClasses[student.residencyStatus]}`}
                >
                  {RESIDENCY_STATUS_LABELS[student.residencyStatus]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
