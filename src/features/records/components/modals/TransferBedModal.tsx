import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../types/record.type'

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="text-lg font-bold text-slate-900">Chuyển giường cùng phòng</p>
          <button onClick={onClose} className="rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition p-1">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
            Giường hiện tại: <span className="font-bold">{record.bedCode}</span> (Phòng {record.roomCode})
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Chọn giường trống mới <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-2 gap-3 mt-2">
              {availableBeds.map((bed) => (
                <button
                  key={bed.code}
                  type="button"
                  onClick={() => setSelectedBed(bed.code)}
                  className={`rounded-xl border p-3 text-center transition ${
                    selectedBed === bed.code 
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 font-bold shadow-sm ring-1 ring-emerald-600' 
                      : 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700'
                  }`}
                >
                  {bed.code}
                </button>
              ))}
            </div>
            {availableBeds.length === 0 && (
              <p className="text-sm text-red-500 mt-2">Không còn giường trống trong phòng này.</p>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-200 transition">
            Đóng
          </button>
          <button
            onClick={() => onConfirm({ newBedCode: selectedBed })}
            disabled={!selectedBed}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Xác nhận đổi
          </button>
        </div>
      </div>
    </div>
  )
}
