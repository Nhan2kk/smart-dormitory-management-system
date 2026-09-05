import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../../../common/types'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (reason: string) => void
}

export function CancelRecordModal({ record, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="text-[18px] font-semibold text-app">Hủy hồ sơ lưu trú</p>
          <button
            onClick={onClose}
            className="rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-[13px] text-app-muted mb-4">
            Bạn đang yêu cầu hủy hồ sơ{' '}
            <span className="font-bold text-app">{record.contractCode}</span> của sinh viên{' '}
            <span className="font-bold text-app">{record.studentName}</span>. Hành động này không
            thể hoàn tác.
          </p>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-app">
              Lý do hủy <span className="text-danger">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do hủy hồ sơ..."
              className="w-full rounded-xl border border-app-border bg-surface-muted p-3 text-[13px] outline-none transition focus:border-app-border focus:bg-surface min-h-[100px]"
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
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim()}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-on-primary bg-danger hover:bg-danger transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận Hủy
          </button>
        </div>
      </div>
    </div>
  )
}
