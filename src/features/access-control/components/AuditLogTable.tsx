import { DataTable } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { UserAccessDto } from '../api/access-control.api'
import type { AuditLogDto } from '../../audit-logs/api/audit-log.api'
import { formatDateTime } from '../../../common/utils/date'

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
  TAO_YEU_CAU_TRA_PHONG: 'Gửi yêu cầu trả phòng',
  TIEP_NHAN_YEU_CAU_TRA_PHONG: 'Tiếp nhận yêu cầu trả phòng',
  TU_CHOI_YEU_CAU_TRA_PHONG: 'Từ chối yêu cầu trả phòng',
  KIEM_TRA_TAI_SAN_TRA_PHONG: 'Kiểm tra tài sản trả phòng',
  TAO_HOA_DON_TRA_PHONG: 'Tạo hóa đơn trả phòng',
  THANH_TOAN_HOA_DON_TRA_PHONG: 'Thanh toán hóa đơn trả phòng',
  HOAN_TIEN_TRA_PHONG: 'Hoàn tiền trả phòng',
  HOAN_TIEN_CHUYEN_PHONG: 'Hoàn tiền chuyển phòng',
  DUYET_YEU_CAU_TRA_PHONG: 'Duyệt yêu cầu trả phòng',
  THA_GIUONG_TRA_PHONG: 'Thả giường khi trả phòng',
  DANH_DAU_CHUA_HOAN_TAT_CONG_NO: 'Đánh dấu chưa hoàn tất công nợ',
  HOAN_TAT_NGOAI_QUY_TRINH: 'Hoàn tất ngoài quy trình',
  HET_HAN_YEU_CAU_TRA_PHONG: 'Yêu cầu trả phòng hết hạn',
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return typeof value === 'string' ? value : JSON.stringify(value)
}

export function AuditLogTable({ auditLogs, users }: AuditLogTableProps) {
  const userNames = new Map(users.map((user) => [user.id, user.fullName]))
  const columns: DataTableColumn<AuditLogDto>[] = [
    {
      key: 'index',
      header: 'STT',
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_audit, index) => index + 1,
    },
    {
      key: 'occurredAt',
      header: 'Thời gian',
      align: 'center',
      width: 140,
      render: (audit) => formatDateTime(audit.occurredAt, { seconds: true }),
    },
    {
      key: 'actor',
      header: 'Người thao tác',
      width: 150,
      cellClassName: 'whitespace-normal break-words',
      render: (audit) => audit.actorName || userNames.get(audit.actorId) || audit.actorUsername,
    },
    {
      key: 'action',
      header: 'Hành động',
      width: 180,
      cellClassName: 'whitespace-normal break-words',
      render: (audit) => ACTION_NAMES[audit.action] ?? audit.action,
    },
    {
      key: 'target',
      header: 'Đối tượng',
      width: 190,
      cellClassName: 'whitespace-normal break-words',
      render: (audit) => (
        <>
          <span className="block font-medium">{audit.targetType}</span>
          <code className="text-app-muted break-all text-xs">{audit.targetId}</code>
        </>
      ),
    },
    {
      key: 'beforeData',
      header: 'Trước thay đổi',
      width: 280,
      cellClassName: 'whitespace-normal break-all font-mono text-xs',
      render: (audit) => displayValue(audit.beforeData),
    },
    {
      key: 'afterData',
      header: 'Sau thay đổi',
      // Cột JSON dài nhất: để rộng, bảng cuộn ngang khi màn hình hẹp.
      width: 560,
      cellClassName: 'whitespace-normal break-all font-mono text-xs',
      render: (audit) => displayValue(audit.afterData),
    },
  ]

  return (
    <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
      <DataTable
        tableId="access-control.audit-log"
        rows={auditLogs}
        columns={columns}
        getRowKey={(audit) => audit.id}
        emptyContent="Chưa có thay đổi phân quyền nào được ghi nhận."
        minWidth={1564}
        rowClassName="align-top"
        pagination={{}}
      />
    </section>
  )
}
