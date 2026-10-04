import { DataTable } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { AuditLogDto } from '../api/audit-log.api'

type AuditLogsTableProps = {
  logs: AuditLogDto[]
  isLoading: boolean
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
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
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
}

function AuditData({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="bg-surface-muted rounded-lg p-2">
      <span className="text-app-muted block text-xs font-semibold">{label}</span>
      <pre className="app-scrollbar mt-1 max-h-44 overflow-auto whitespace-pre-wrap break-all text-xs">
        {displayValue(value)}
      </pre>
    </div>
  )
}

export function AuditLogsTable({
  logs,
  isLoading,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: AuditLogsTableProps) {
  const columns: DataTableColumn<AuditLogDto>[] = [
    {
      key: 'index',
      header: 'STT',
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_log, index) => index + 1,
    },
    {
      key: 'occurredAt',
      header: 'Thời gian',
      minWidth: 160,
      render: (log) =>
        new Intl.DateTimeFormat('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date(log.occurredAt)),
    },
    {
      key: 'actor',
      header: 'Người thao tác',
      minWidth: 160,
      cellClassName: 'whitespace-normal',
      render: (log) => (
        <>
          <span className="text-app block font-medium">{log.actorName}</span>
          <span className="text-app-muted block">{log.actorUsername}</span>
        </>
      ),
    },
    {
      key: 'action',
      header: 'Hành động',
      minWidth: 230,
      cellClassName: 'whitespace-normal break-words',
      render: (log) => (
        <>
          <span className="block font-medium">{ACTION_NAMES[log.action] ?? log.action}</span>
          <span className="text-app-muted">{log.description}</span>
        </>
      ),
    },
    {
      key: 'target',
      header: 'Đối tượng',
      minWidth: 190,
      cellClassName: 'whitespace-normal break-words',
      render: (log) => (
        <>
          <span className="block font-medium">{log.targetName ?? log.targetType}</span>
          <code className="text-app-muted break-all text-xs">{log.targetId}</code>
        </>
      ),
    },
    {
      key: 'request',
      header: 'Request',
      minWidth: 350,
      cellClassName: 'whitespace-normal break-all',
      render: (log) => (
        <>
          <code className="block text-xs">
            {log.httpMethod} {log.requestPath}
          </code>
          <span className="text-app-muted block">IP: {log.ipAddress}</span>
          <span className="text-app-muted block text-xs">ID: {log.requestId}</span>
        </>
      ),
    },
    {
      key: 'outcome',
      header: 'Kết quả',
      minWidth: 110,
      align: 'center',
      render: (log) => (
        <span
          className={`status-badge ${log.outcome === 'SUCCESS' ? 'soft-success' : 'soft-danger'}`}
        >
          {log.outcome}
        </span>
      ),
    },
    {
      key: 'details',
      header: 'Chi tiết',
      minWidth: 280,
      cellClassName: 'whitespace-normal',
      render: (log) => (
        <details>
          <summary className="text-primary cursor-pointer font-medium">Xem dữ liệu</summary>
          <div className="mt-2 grid gap-2">
            <AuditData label="Trước thay đổi" value={log.beforeData} />
            <AuditData label="Sau thay đổi" value={log.afterData} />
            <AuditData label="Metadata" value={log.metadata} />
            <div className="text-app-muted break-all text-xs">
              User-Agent: {log.userAgent ?? '—'} · Schema: v{log.schemaVersion}
            </div>
          </div>
        </details>
      ),
    },
  ]

  return (
    <DataTable
      tableId="audit-logs.list"
      rows={logs}
      columns={columns}
      getRowKey={(log) => log.id}
      isLoading={isLoading}
      emptyContent="Không có nhật ký phù hợp."
      minWidth={1544}
      rowClassName="align-top"
      pagination={{ currentPage, pageSize, onPageChange, onPageSizeChange }}
    />
  )
}
