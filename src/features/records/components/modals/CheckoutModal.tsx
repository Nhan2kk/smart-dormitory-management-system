import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../types/record.type'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: { actualCheckoutDate: string; reason: string }) => void
}

export function CheckoutModal({ record, onClose, onConfirm }: Props) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="text-lg font-bold text-slate-900">Trả phòng & Kết thúc lưu trú</p>
          <button onClick={onClose} className="rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition p-1">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <div className="font-semibold mb-1">Thông tin hiện tại:</div>
            <div>Sinh viên: <span className="font-bold">{record.studentName}</span></div>
            <div>Phòng: <span className="font-bold">{record.roomCode}</span> - Tòa: <span className="font-bold">{record.buildingName}</span></div>
            <div>Hạn hợp đồng: <span className="font-bold">{record.endDate}</span></div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Ngày trả phòng thực tế <span className="text-red-500">*</span></label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Lý do trả phòng</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Đã tốt nghiệp, Chuyển trường..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white min-h-[80px]"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-200 transition">
            Đóng
          </button>
          <button
            onClick={() => onConfirm({ actualCheckoutDate: date, reason })}
            disabled={!date}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  )
}
