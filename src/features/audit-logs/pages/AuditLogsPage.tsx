import { RefreshCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { auditLogApi, type AuditLogDto } from '../api/audit-log.api'

const ACTION_NAMES: Record<string, string> = {
  CAP_NHAT_QUYEN_VAI_TRO: 'Cập nhật quyền vai trò',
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
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
}

export function AuditLogsPage() {
  const { notify } = useAppStore()
  const [logs, setLogs] = useState<AuditLogDto[]>([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)

  const loadLogs = async () => {
    setLoading(true)
    try {
      setLogs(await auditLogApi.getLatest())
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể tải nhật ký hệ thống', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    auditLogApi
      .getLatest()
      .then((data) => {
        if (!cancelled) setLogs(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          notify(error instanceof Error ? error.message : 'Không thể tải nhật ký hệ thống', 'error')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify])

  const filteredLogs = useMemo(() => {
    const value = keyword.trim().toLocaleLowerCase('vi-VN')
    if (!value) return logs
    return logs.filter((log) =>
      [
        log.requestId,
        log.action,
        log.description,
        log.actorName,
        log.actorUsername,
        log.targetId,
        log.targetName,
        log.requestPath,
        log.ipAddress,
      ].some((field) => field?.toLocaleLowerCase('vi-VN').includes(value)),
    )
  }, [keyword, logs])

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">Nhật ký hệ thống</h1>
          <p className="text-app-muted mt-1">
            Theo dõi phân quyền, đăng ký KTX, thông báo và thanh toán. Hiển thị 100 sự kiện mới
            nhất.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadLogs()} disabled={loading}>
          <RefreshCcw size={15} className={loading ? 'animate-spin' : ''} />
          Làm mới
        </Button>
      </div>

      <label className="border-app-border bg-surface flex max-w-xl items-center rounded-lg border px-3">
        <Search className="text-app-muted" size={16} />
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm request ID, người thao tác, hành động, đối tượng, endpoint..."
          className="text-app w-full bg-transparent px-2 py-2.5 outline-none"
        />
      </label>

      <section className="border-app-border bg-surface min-h-0 flex-1 overflow-auto rounded-xl border">
        <table className="w-full min-w-[1180px] border-collapse">
          <thead className="bg-surface-muted text-app sticky top-0 z-10">
            <tr>
              {[
                'Thời gian',
                'Người thao tác',
                'Hành động',
                'Đối tượng',
                'Request',
                'Kết quả',
                'Chi tiết',
              ].map((label) => (
                <th key={label} className="border-app-border border p-3 text-left">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-secondary/10 align-top">
                <td className="border-app-border whitespace-nowrap border p-3">
                  {new Intl.DateTimeFormat('vi-VN', {
                    dateStyle: 'short',
                    timeStyle: 'medium',
                  }).format(new Date(log.occurredAt))}
                </td>
                <td className="border-app-border border p-3">
                  <span className="text-app block font-medium">{log.actorName}</span>
                  <span className="text-app-muted block">{log.actorUsername}</span>
                </td>
                <td className="border-app-border border p-3">
                  <span className="block font-medium">
                    {ACTION_NAMES[log.action] ?? log.action}
                  </span>
                  <span className="text-app-muted">{log.description}</span>
                </td>
                <td className="border-app-border border p-3">
                  <span className="block font-medium">{log.targetName ?? log.targetType}</span>
                  <code className="text-app-muted text-xs">{log.targetId}</code>
                </td>
                <td className="border-app-border border p-3">
                  <code className="block text-xs">
                    {log.httpMethod} {log.requestPath}
                  </code>
                  <span className="text-app-muted block">IP: {log.ipAddress}</span>
                  <span className="text-app-muted block text-xs">ID: {log.requestId}</span>
                </td>
                <td className="border-app-border border p-3">
                  <span className="status-badge soft-success">{log.outcome}</span>
                </td>
                <td className="border-app-border min-w-72 border p-3">
                  <details>
                    <summary className="text-primary cursor-pointer font-medium">
                      Xem dữ liệu
                    </summary>
                    <div className="mt-2 grid gap-2">
                      <AuditData label="Trước thay đổi" value={log.beforeData} />
                      <AuditData label="Sau thay đổi" value={log.afterData} />
                      <AuditData label="Metadata" value={log.metadata} />
                      <div className="text-app-muted break-all text-xs">
                        User-Agent: {log.userAgent ?? '—'} · Schema: v{log.schemaVersion}
                      </div>
                    </div>
                  </details>
                </td>
              </tr>
            ))}
            {!loading && filteredLogs.length === 0 && (
              <tr>
                <td colSpan={7} className="text-app-muted p-10 text-center">
                  Không có nhật ký phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {loading && <LoadingOverlay />}
      </section>
    </div>
  )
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
