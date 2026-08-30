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

export function StudentDetails({ student }: { student: Student }) {
  const { t, i18n } = useTranslation()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
          Thông tin cá nhân
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Họ và tên</span>
            <span className="text-[13px] font-semibold text-app">{student.fullName}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Mã số sinh viên</span>
            <span className="text-[13px] font-semibold text-app">{student.studentCode}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Giới tính</span>
            <span className="text-[13px] font-medium text-app">
              {t(GENDER_LABELS[student.gender])}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Ngày sinh</span>
            <span className="text-[13px] font-medium text-app">
              {formatDate(student.dateOfBirth, i18n.resolvedLanguage)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Số CCCD</span>
            <span className="text-[13px] font-medium text-app">{student.cccd || '—'}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Địa chỉ thường trú</span>
            <span className="text-[13px] font-medium text-app">{student.address || '—'}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
          Thông tin liên hệ
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Số điện thoại</span>
            <span className="text-[13px] font-medium text-app">{student.phone}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Email</span>
            <span className="text-[13px] font-medium text-app">{student.email}</span>
          </div>
          <div className="flex flex-col gap-1 col-span-2">
            <span className="text-[13px] text-app-muted font-medium">
              Liên hệ khẩn cấp (Người nhà)
            </span>
            <span className="text-[13px] font-medium text-app">
              {student.emergencyContact || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
          Thông tin học tập
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Khoa</span>
            <span className="text-[13px] font-medium text-app">{student.faculty || '—'}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Khóa học / Lớp</span>
            <span className="text-[13px] font-medium text-app">{student.course || '—'}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
          Thông tin lưu trú
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Phòng đang ở</span>
            <span className="text-[13px] font-medium text-app">
              {student.roomNumber || 'Chưa xếp phòng'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Trạng thái cư trú</span>
            <div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[13px] font-medium ${residencyClasses[student.residencyStatus]}`}
              >
                {RESIDENCY_STATUS_LABELS[student.residencyStatus]}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Thời gian bắt đầu</span>
            <span className="text-[13px] font-medium text-app">
              {student.startDate ? formatDate(student.startDate, i18n.resolvedLanguage) : '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Thời gian kết thúc</span>
            <span className="text-[13px] font-medium text-app">
              {student.endDate ? formatDate(student.endDate, i18n.resolvedLanguage) : '—'}
            </span>
          </div>
        </div>
      </div>

      {student.notes && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
            Ghi chú
          </h3>
          <p className="text-[13px] text-app whitespace-pre-wrap">{student.notes}</p>
        </div>
      )}
    </div>
  )
}
