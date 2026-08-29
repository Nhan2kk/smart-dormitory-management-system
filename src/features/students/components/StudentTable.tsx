
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import { GENDER_LABELS } from '../constants'
import type { Student } from '../../../common/types'

const RESIDENCY_STATUS_LABELS: Record<string, string> = {
  resident: 'Đang lưu trú',
  checked_out: 'Đã trả phòng',
  pending: 'Chờ xét duyệt trả phòng'
}

const residencyClasses: Record<string, string> = {
  resident: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  checked_out: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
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
      <table className="w-full min-w-[1000px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 bg-slate-50/90 backdrop-blur z-10 border-b border-slate-100 uppercase tracking-wide text-xs text-slate-500 font-semibold">
          <tr>
            <th className="px-5 py-3">Sinh viên</th>
            <th className="px-5 py-3">Giới tính</th>
            <th className="px-5 py-3">Khoa / Khóa</th>
            <th className="px-5 py-3">Phòng ở</th>
            <th className="px-5 py-3">Ngày sinh</th>
            <th className="px-5 py-3">Trạng thái lưu trú</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student) => (
            <tr
              key={student.id}
              className="hover:bg-slate-50 cursor-pointer transition"
              onClick={() => onView(student)}
            >
              <td className="px-5 py-4">
                <div className="font-semibold text-slate-900">{student.fullName}</div>
                <div className="text-slate-500 text-xs mt-0.5">
                  MSSV: {student.studentCode}
                </div>
              </td>
              <td className="px-5 py-4 text-slate-700">{t(GENDER_LABELS[student.gender])}</td>
              <td className="px-5 py-4">
                <div className="text-slate-900">{student.faculty ?? '—'}</div>
                <div className="text-slate-500 text-xs mt-0.5">{student.course ?? '—'}</div>
              </td>
              <td className="px-5 py-4 font-medium text-slate-900">{student.roomNumber ?? '—'}</td>
              <td className="px-5 py-4 text-slate-700">
                {formatDate(student.dateOfBirth, i18n.resolvedLanguage)}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${residencyClasses[student.residencyStatus]}`}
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
