import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../../../common/types'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: { actualCheckoutDate: string; reason: string }) => void
}

export function CheckoutModal({ record, onClose, onConfirm }: Props) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="text-[18px] font-semibold text-app">Trả phòng & Kết thúc lưu trú</p>
          <button
            onClick={onClose}
            className="rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-primary bg-primary/10 p-4 text-[13px] text-primary">
            <div className="font-semibold mb-1">Thông tin hiện tại:</div>
            <div>
              Sinh viên: <span className="font-bold">{record.studentName}</span>
            </div>
            <div>
              Phòng: <span className="font-bold">{record.roomCode}</span> - Tòa:{' '}
              <span className="font-bold">{record.buildingName}</span>
            </div>
            <div>
              Hạn hợp đồng: <span className="font-bold">{record.endDate}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-app">
              Ngày trả phòng thực tế <span className="text-danger">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-app-border bg-surface-muted p-3 text-[13px] outline-none transition focus:border-app-border focus:bg-surface"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-app">Lý do trả phòng</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Đã tốt nghiệp, Chuyển trường..."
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
            onClick={() => onConfirm({ actualCheckoutDate: date, reason })}
            disabled={!date}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-on-primary bg-primary hover:bg-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  )
}
