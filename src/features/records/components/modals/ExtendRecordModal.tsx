import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../../../common/types'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: { durationMonths: number; startDate: string; reason: string }) => void
}

export function ExtendRecordModal({ record, onClose, onConfirm }: Props) {
  // Start date should be right after the current end date
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(record.endDate)
    d.setDate(d.getDate() + 1)
    return d.toISOString().split('T')[0]
  })
  const [duration, setDuration] = useState('6')
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="text-[18px] font-semibold text-app">Gia hạn lưu trú</p>
          <button
            onClick={onClose}
            className="rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-primary bg-primary/10 p-4 text-[13px] text-primary">
            Hợp đồng hiện tại của sinh viên <span className="font-bold">{record.studentName}</span>{' '}
            sẽ hết hạn vào ngày <span className="font-bold">{record.endDate}</span>.
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[13px] font-semibold text-app">Ngày bắt đầu gia hạn</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-app-border bg-surface-muted p-3 text-[13px] outline-none transition focus:border-app-border focus:bg-surface"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[13px] font-semibold text-app">Kỳ hạn mới</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-app-border bg-surface-muted p-3 text-[13px] outline-none transition focus:border-app-border focus:bg-surface"
              >
                <option value="1">1 tháng</option>
                <option value="3">3 tháng</option>
                <option value="6">6 tháng</option>
                <option value="12">1 năm</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-app">Lý do gia hạn / Ghi chú</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập ghi chú..."
              className="w-full rounded-xl border border-app-border bg-surface-muted p-3 text-[13px] outline-none transition focus:border-app-border focus:bg-surface min-h-[80px]"
            />
          </div>
        </div>

        <div className="border-t border-app-border bg-surface-muted p-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-app-muted hover:bg-surface-muted transition"
          >
            Đóng
          </button>
          <button
            onClick={() => onConfirm({ durationMonths: Number(duration), startDate, reason })}
            disabled={!startDate}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-on-primary bg-primary hover:bg-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tạo yêu cầu gia hạn
          </button>
        </div>
      </div>
    </div>
  )
}
