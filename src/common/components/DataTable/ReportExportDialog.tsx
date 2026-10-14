import { useState } from 'react'
import type { DataTableColumn } from '../../types'
import { exportTable } from '../../services/report-export'
export function ReportExportDialog<T>({
  columns,
  rows,
  title,
  serverPaginated,
  loadRows,
  onClose,
}: {
  columns: DataTableColumn<T>[]
  rows: T[]
  title: string
  serverPaginated: boolean
  loadRows?: () => Promise<T[]>
  onClose: () => void
}) {
  const [selected, setSelected] = useState(columns.map((column) => column.key))
  const [metadata, setMetadata] = useState({
    title,
    unit: 'BAN QUẢN LÝ KÝ TÚC XÁ',
    reportCode: '',
    period: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async () => {
    setBusy(true)
    setError('')
    try {
      await exportTable(
        loadRows ? await loadRows() : rows,
        columns.filter((column) => selected.includes(column.key)),
        metadata,
      )
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể xuất báo cáo')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Xuất báo cáo Excel"
    >
      <div className="bg-surface text-app w-full max-w-lg rounded-xl p-5 shadow-xl max-h-[90vh] overflow-auto">
        <h2 className="mb-4 text-lg font-semibold">Xuất báo cáo Excel</h2>
        {(['title', 'unit', 'reportCode', 'period'] as const).map((key, index) => (
          <label key={key} className="mb-3 block text-sm">
            {['Tiêu đề báo cáo', 'Tên đơn vị / phòng ban', 'Mã báo cáo', 'Kỳ báo cáo'][index]}
            <input
              className="border-app-border bg-surface-muted mt-1 w-full rounded border p-2"
              value={metadata[key]}
              maxLength={key === 'reportCode' ? 100 : 200}
              disabled={busy}
              onChange={(event) =>
                setMetadata((previous) => ({ ...previous, [key]: event.target.value }))
              }
            />
          </label>
        ))}
        <p className="mb-2 text-sm">Chọn cột xuất (theo thứ tự bảng hiện tại)</p>
        <div className="grid grid-cols-2 gap-2">
          {columns.map((column) => (
            <label key={column.key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={busy}
                checked={selected.includes(column.key)}
                onChange={(event) =>
                  setSelected((previous) =>
                    event.target.checked
                      ? [...previous, column.key]
                      : previous.filter((key) => key !== column.key),
                  )
                }
              />
              {column.header}
            </label>
          ))}
        </div>
        <p className="text-app-muted mt-3 text-sm">
          {loadRows
            ? 'Xuất toàn bộ dữ liệu khớp bộ lọc hiện tại.'
            : serverPaginated
              ? 'Xuất dữ liệu của trang hiện tại.'
              : `Xuất ${rows.length} dòng dữ liệu.`}
        </p>
        {error && (
          <p role="alert" className="mt-3 text-red-600">
            {error}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-3">
          <button disabled={busy} onClick={onClose}>
            Hủy
          </button>
          <button
            className="bg-primary rounded px-4 py-2 text-white disabled:opacity-50"
            disabled={busy || !selected.length || !metadata.title.trim()}
            onClick={() => void run()}
          >
            {busy ? 'Đang chuẩn bị báo cáo…' : 'Xuất Excel'}
          </button>
        </div>
      </div>
    </div>
  )
}
