import type { UserAccessDto } from '../api/access-control.api'
import type { AuditLogDto } from '../../audit-logs/api/audit-log.api'

type AuditLogTableProps = {
  auditLogs: AuditLogDto[]
  users: UserAccessDto[]
}

const ACTION_NAMES: Record<string, string> = {
  CAP_NHAT_QUYEN_VAI_TRO: 'Cập nhật quyền vai trò',
  CAP_NHAT_QUYEN_NHAN_VIEN: 'Cập nhật quyền nhân viên',
  DOI_VAI_TRO: 'Đổi vai trò người dùng',
  DOI_TRANG_THAI: 'Đổi trạng thái tài khoản',
  TAO_DANG_KY_KTX: 'Tạo đăng ký KTX',
  THANH_TOAN_DANG_KY_KTX: 'Thanh toán đăng ký KTX',
  HUY_DANG_KY_KTX: 'Hủy đăng ký KTX',
  DUYET_DANG_KY_KTX: 'Duyệt đăng ký KTX',
  TU_CHOI_DANG_KY_KTX: 'Từ chối đăng ký KTX',
  HET_HAN_DANG_KY_KTX: 'Đăng ký KTX hết hạn',
  THANH_TOAN_HOA_DON: 'Thanh toán hóa đơn',
  GUI_THONG_BAO_TRUC_TIEP: 'Gửi thông báo trực tiếp',
  TAO_THONG_BAO: 'Tạo thông báo',
  CAP_NHAT_THONG_BAO: 'Cập nhật thông báo',
  LEN_LICH_THONG_BAO: 'Lên lịch thông báo',
  PHAT_HANH_THONG_BAO: 'Phát hành thông báo',
  HUY_THONG_BAO: 'Hủy thông báo',
  PHAT_HANH_THONG_BAO_TU_DONG: 'Tự động phát hành thông báo',
  KHOI_PHUC_PHAT_HANH_THONG_BAO: 'Khôi phục phát hành thông báo',
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return typeof value === 'string' ? value : JSON.stringify(value)
}

export function AuditLogTable({ auditLogs, users }: AuditLogTableProps) {
  const userNames = new Map(users.map((user) => [user.id, user.fullName]))

  return (
    <section className="border-app-border bg-surface min-h-0 flex-1 overflow-auto rounded-xl border">
      <table className="w-full min-w-[980px] border-collapse">
        <thead className="bg-surface-muted text-app sticky top-0">
          <tr>
            {[
              'Thời gian',
              'Người thao tác',
              'Hành động',
              'Đối tượng',
              'Trước thay đổi',
              'Sau thay đổi',
            ].map((label) => (
              <th key={label} className="border-app-border border p-3 text-left">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {auditLogs.map((audit) => (
            <tr key={audit.id} className="hover:bg-secondary/10 align-top">
              <td className="border-app-border whitespace-nowrap border p-3">
                {new Intl.DateTimeFormat('vi-VN', {
                  dateStyle: 'short',
                  timeStyle: 'medium',
                }).format(new Date(audit.occurredAt))}
              </td>
              <td className="border-app-border border p-3">
                {audit.actorName || userNames.get(audit.actorId) || audit.actorUsername}
              </td>
              <td className="border-app-border border p-3">
                {ACTION_NAMES[audit.action] ?? audit.action}
              </td>
              <td className="border-app-border border p-3">
                <span className="block font-medium">{audit.targetType}</span>
                <code className="text-app-muted text-xs">{audit.targetId}</code>
              </td>
              <td className="border-app-border max-w-64 break-words border p-3">
                {displayValue(audit.beforeData)}
              </td>
              <td className="border-app-border max-w-64 break-words border p-3">
                {displayValue(audit.afterData)}
              </td>
            </tr>
          ))}
          {auditLogs.length === 0 && (
            <tr>
              <td colSpan={6} className="text-app-muted p-8 text-center">
                Chưa có thay đổi phân quyền nào được ghi nhận.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  )
}
