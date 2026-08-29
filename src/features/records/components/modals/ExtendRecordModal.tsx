import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../types/record.type'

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="text-lg font-bold text-slate-900">Gia hạn lưu trú</p>
          <button onClick={onClose} className="rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition p-1">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
            Hợp đồng hiện tại của sinh viên <span className="font-bold">{record.studentName}</span> sẽ hết hạn vào ngày <span className="font-bold">{record.endDate}</span>.
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Ngày bắt đầu gia hạn</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Kỳ hạn mới</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              >
                <option value="1">1 tháng</option>
                <option value="3">3 tháng</option>
                <option value="6">6 tháng</option>
                <option value="12">1 năm</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Lý do gia hạn / Ghi chú</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập ghi chú..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white min-h-[80px]"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-200 transition">
            Đóng
          </button>
          <button
            onClick={() => onConfirm({ durationMonths: Number(duration), startDate, reason })}
            disabled={!startDate}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tạo yêu cầu gia hạn
          </button>
        </div>
      </div>
    </div>
  )
}
