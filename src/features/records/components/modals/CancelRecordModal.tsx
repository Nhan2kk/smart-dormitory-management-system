import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../types/record.type'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (reason: string) => void
}

export function CancelRecordModal({ record, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="text-lg font-bold text-slate-900">Hủy hồ sơ lưu trú</p>
          <button onClick={onClose} className="rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition p-1">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-sm text-slate-600 mb-4">
            Bạn đang yêu cầu hủy hồ sơ <span className="font-bold text-slate-900">{record.contractCode}</span> của sinh viên <span className="font-bold text-slate-900">{record.studentName}</span>.
            Hành động này không thể hoàn tác.
          </p>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Lý do hủy <span className="text-red-500">*</span></label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do hủy hồ sơ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white min-h-[100px]"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-200 transition">
            Đóng
          </button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim()}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận Hủy
          </button>
        </div>
      </div>
    </div>
  )
}
