import { useCallback, useEffect, useState } from 'react'
import { httpClient } from '../../../common/services/axios'
import { getErrorMessage } from '../../../common/services/interceptor'
import { useAppStore } from '../../../app/store'

interface SepayTransaction {
  id: number
  code: string | null
  content: string | null
  accountNumber: string | null
  transferAmount: number
  processingStatus: string
  reviewReason: string | null
  registrationId: string | null
  receivedAt: string
  resolutionNote: string | null
}
interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
}

export function SepayReconciliationPanel() {
  const { notify } = useAppStore()
  const [rows, setRows] = useState<SepayTransaction[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [filter, setFilter] = useState('REVIEW_REQUIRED')
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await httpClient<Page<SepayTransaction>>(
        '/management/payments/sepay-transactions/search',
        {
          method: 'POST',
          body: JSON.stringify({ page, size: 20, processingStatus: filter || null }),
        },
      )
      setRows(result.content)
      setTotalPages(result.totalPages)
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setLoading(false)
    }
  }, [page, filter, notify])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const resolve = async (id: number) => {
    const note = window.prompt('Ghi chú cách xử lý giao dịch (ví dụ: đã hoàn tiền thủ công)')
    if (!note?.trim()) return
    try {
      await httpClient(`/management/payments/sepay-transactions/${id}/resolution`, {
        method: 'POST',
        body: JSON.stringify({ note: note.trim() }),
      })
      notify('Đã ghi nhận đối soát', 'success')
      await load()
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    }
  }

  return (
    <section className="border-app-border bg-surface overflow-auto rounded-xl border p-4">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Giao dịch SePay</h2>
        <select
          aria-label="Trạng thái đối soát"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value)
            setPage(0)
          }}
        >
          <option value="REVIEW_REQUIRED">Cần đối soát</option>
          <option value="MATCHED">Đã khớp</option>
          <option value="IGNORED">Bỏ qua</option>
          <option value="RESOLVED">Đã xử lý</option>
          <option value="">Tất cả</option>
        </select>
        <button type="button" onClick={() => void load()}>
          Tải lại
        </button>
      </div>
      {loading && <p>Đang tải…</p>}
      <table className="w-full text-left">
        <thead>
          <tr>
            <th>ID</th>
            <th>Mã</th>
            <th>Số tiền</th>
            <th>Lý do</th>
            <th>Đơn</th>
            <th>Nhận lúc</th>
            <th>Xử lý</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td>{row.id}</td>
              <td>{row.code ?? row.content ?? '—'}</td>
              <td>{new Intl.NumberFormat('vi-VN').format(row.transferAmount)} ₫</td>
              <td>{row.reviewReason ?? row.processingStatus}</td>
              <td>{row.registrationId ?? '—'}</td>
              <td>{new Date(row.receivedAt).toLocaleString('vi-VN')}</td>
              <td>
                {row.processingStatus === 'REVIEW_REQUIRED' && (
                  <button type="button" onClick={() => void resolve(row.id)}>
                    Đánh dấu đã xử lý
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 && <p>Không có giao dịch.</p>}
      <div className="mt-4 flex gap-4">
        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Trước
        </button>
        <span>
          Trang {page + 1}/{Math.max(1, totalPages)}
        </span>
        <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
          Sau
        </button>
      </div>
    </section>
  )
}
