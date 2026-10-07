import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { studentApi } from '../api/student.api'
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

type FieldItem = {
  label: string
  value: string | null | undefined
  span?: boolean
  copyable?: boolean
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(value)
          .then(() => {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          })
          .catch(() => setCopied(false))
      }}
      className="text-primary interactive-muted inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[12px] font-semibold"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? 'Đã chép' : 'Sao chép'}
    </button>
  )
}

function Section({ title, items }: { title: string; items: FieldItem[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">{title}</h3>
      <div className="grid grid-cols-2 gap-4">
        {items.map((item) => (
          <div key={item.label} className={`flex flex-col gap-1 ${item.span ? 'col-span-2' : ''}`}>
            <span className="text-[13px] text-app-muted font-medium">{item.label}</span>
            {/* Hiển thị nguyên giá trị BE trả về (kể cả số tài khoản, không che) */}
            <span className="flex items-center gap-2 text-[13px] font-medium text-app break-words">
              {item.value || '—'}
              {item.copyable && item.value && <CopyButton value={item.value} />}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function StudentDetails({ student: listStudent }: { student: Student }) {
  const { t, i18n } = useTranslation()
  // Danh sách có thể thiếu/che một số trường: tải bản chi tiết rồi gộp đè lên (lỗi thì giữ bản danh sách)
  const [loaded, setLoaded] = useState<Student | null>(null)
  useEffect(() => {
    let cancelled = false
    studentApi
      .getById(listStudent.id)
      .then((result) => {
        if (!cancelled) setLoaded(result)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [listStudent.id])
  const detail = loaded?.id === listStudent.id ? loaded : null
  const student: Student = detail ? { ...listStudent, ...detail } : listStudent
  const date = (value?: string | null) => (value ? formatDate(value, i18n.resolvedLanguage) : '')

  return (
    <div className="flex flex-col gap-5">
      <Section
        title="Thông tin cá nhân"
        items={[
          { label: 'Họ và tên', value: student.fullName },
          { label: 'Mã số sinh viên', value: student.studentCode },
          { label: 'Giới tính', value: t(GENDER_LABELS[student.gender]) },
          { label: 'Ngày sinh', value: date(student.dateOfBirth) },
          { label: 'Nơi sinh', value: student.placeOfBirth },
          { label: 'Quốc tịch', value: student.nationality },
          { label: 'Dân tộc', value: student.ethnicity },
          { label: 'Tôn giáo', value: student.religion },
          { label: 'Đối tượng', value: student.studentType },
          { label: 'Diện chính sách', value: student.policyCategory },
          { label: 'Khu vực', value: student.region },
        ]}
      />

      <Section
        title="Giấy tờ tùy thân"
        items={[
          { label: 'Loại giấy tờ', value: student.documentType },
          { label: 'Số giấy tờ (CCCD)', value: student.cccd },
          { label: 'Ngày cấp', value: date(student.documentIssueDate) },
          { label: 'Nơi cấp', value: student.documentIssuedBy },
          { label: 'Ngày hết hạn', value: date(student.documentExpiryDate) },
        ]}
      />

      <Section
        title="Thông tin liên hệ"
        items={[
          { label: 'Số điện thoại', value: student.phone },
          { label: 'Email', value: student.email },
          { label: 'Địa chỉ thường trú', value: student.address, span: true },
          { label: 'Địa chỉ liên hệ', value: student.contactAddress, span: true },
        ]}
      />

      {student.emergencyContacts && student.emergencyContacts.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-app border-b border-app-border pb-2">
            Người liên hệ khẩn cấp
          </h3>
          {student.emergencyContacts.map((contact) => (
            <div key={contact.id} className="border-app-border rounded-lg border p-3 text-[13px]">
              <p className="text-app font-semibold">
                {contact.fullName} · {contact.relationship}
              </p>
              <p className="text-app-muted mt-1">{contact.phone}</p>
              <p className="text-app-muted">{contact.address}</p>
            </div>
          ))}
        </div>
      )}

      <Section
        title="Thông tin học tập"
        items={[
          { label: 'Trường', value: student.university },
          { label: 'Cơ sở', value: student.campus },
          { label: 'Khoa', value: student.faculty },
          { label: 'Ngành', value: student.major },
          { label: 'Chuyên ngành', value: student.specialization },
          { label: 'Lớp', value: student.className },
          { label: 'Khóa học', value: student.course },
          { label: 'Hệ đào tạo', value: student.educationSystem },
          { label: 'Bậc đào tạo', value: student.educationLevel },
          { label: 'Ngày nhập học', value: date(student.enrollmentDate) },
          { label: 'Niên khóa', value: student.coursePeriod },
          { label: 'Năm học hiện tại', value: student.currentAcademicYear },
        ]}
      />

      <Section
        title="Tài khoản ngân hàng"
        items={[
          { label: 'Chủ tài khoản', value: student.accountHolder },
          { label: 'Số tài khoản', value: student.accountNumber, copyable: true },
          { label: 'Ngân hàng', value: student.bankName },
          { label: 'Chi nhánh', value: student.bankBranch },
        ]}
      />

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
                className={`status-badge text-[13px] ${residencyClasses[student.residencyStatus]}`}
              >
                {RESIDENCY_STATUS_LABELS[student.residencyStatus]}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Công nợ KTX</span>
            <div>
              <span
                className={`status-badge text-[13px] ${student.dormFinancialStatus === 'unsettled' ? 'soft-warning' : 'soft-success'}`}
              >
                {t(
                  student.dormFinancialStatus === 'unsettled'
                    ? 'students.dormFinancialStatus.unsettled'
                    : 'students.dormFinancialStatus.cleared',
                )}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Ngày tạo hồ sơ</span>
            <span className="text-[13px] font-medium text-app">
              {date(student.createdAt) || '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Thời gian bắt đầu</span>
            <span className="text-[13px] font-medium text-app">
              {date(student.startDate) || '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-app-muted font-medium">Thời gian kết thúc</span>
            <span className="text-[13px] font-medium text-app">{date(student.endDate) || '—'}</span>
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
