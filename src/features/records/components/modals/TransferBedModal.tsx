import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../../../common/types'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: { newBedCode: string }) => void
}

export function TransferBedModal({ record, onClose, onConfirm }: Props) {
  // Mock list of available beds in the SAME room
  const availableBeds = [
    { code: 'Giường 02', status: 'available' },
    { code: 'Giường 03', status: 'available' },
  ]
  const [selectedBed, setSelectedBed] = useState('')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="text-[18px] font-semibold text-app">Chuyển giường cùng phòng</p>
          <button
            onClick={onClose}
            className="rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-success bg-success/10 p-4 text-[13px] text-success">
            Giường hiện tại: <span className="font-bold">{record.bedCode}</span> (Phòng{' '}
            {record.roomCode})
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-app">
              Chọn giường trống mới <span className="text-danger">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3 mt-2">
              {availableBeds.map((bed) => (
                <button
                  key={bed.code}
                  type="button"
                  onClick={() => setSelectedBed(bed.code)}
                  className={`rounded-xl border p-3 text-center transition ${
                    selectedBed === bed.code
                      ? 'border-success bg-success/10 text-success font-bold shadow-sm ring-1 ring-success/30'
                      : 'border-app-border hover:border-success hover:bg-success/10 text-app'
                  }`}
                >
                  {bed.code}
                </button>
              ))}
            </div>
            {availableBeds.length === 0 && (
              <p className="text-[13px] text-danger mt-2">
                Không còn giường trống trong phòng này.
              </p>
            )}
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
            onClick={() => onConfirm({ newBedCode: selectedBed })}
            disabled={!selectedBed}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-on-primary bg-primary hover:bg-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận đổi
          </button>
        </div>
      </div>
    </div>
  )
}
