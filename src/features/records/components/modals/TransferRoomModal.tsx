import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../types/record.type'
import { Dropdown } from '../../../../common/components'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: { buildingName: string; roomCode: string; bedCode: string; reason: string }) => void
}

export function TransferRoomModal({ record, onClose, onConfirm }: Props) {
  const [building, setBuilding] = useState('')
  const [room, setRoom] = useState('')
  const [bed, setBed] = useState('')
  const [reason, setReason] = useState('')

  const isFormValid = building && room && bed

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="text-lg font-bold text-slate-900">Yêu cầu Chuyển phòng</p>
          <button onClick={onClose} className="rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition p-1">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 flex justify-between items-center">
            <div>
              <div className="text-xs text-slate-500 font-semibold mb-1 uppercase tracking-wide">Phòng hiện tại</div>
              <div className="font-bold text-lg text-slate-900">{record.roomCode} - {record.buildingName}</div>
              <div className="text-slate-600">{record.bedCode}</div>
            </div>
            <div className="text-2xl text-slate-300">→</div>
            <div className="text-right">
              <div className="text-xs text-blue-500 font-semibold mb-1 uppercase tracking-wide">Phòng mới</div>
              <div className="font-bold text-lg text-blue-700">{room ? `${room} - ${building}` : 'Chưa chọn'}</div>
              <div className="text-blue-600">{bed || 'Chưa chọn'}</div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-slate-800">Chọn vị trí mới</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tòa nhà</label>
                <Dropdown
                  value={building}
                  onChange={setBuilding}
                  options={[
                    { value: '', label: 'Chọn tòa...' },
                    { value: 'Tòa A', label: 'Tòa A' },
                    { value: 'Tòa B', label: 'Tòa B' },
                    { value: 'Tòa C', label: 'Tòa C' },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Phòng</label>
                <Dropdown
                  value={room}
                  onChange={setRoom}
                  options={[
                    { value: '', label: 'Chọn phòng...' },
                    { value: 'A102', label: 'A102 (Trống 2 giường)' },
                    { value: 'A103', label: 'A103 (Trống 1 giường)' },
                  ]}
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Giường trống</label>
                <Dropdown
                  value={bed}
                  onChange={setBed}
                  options={[
                    { value: '', label: 'Chọn giường...' },
                    { value: 'Giường 01', label: 'Giường 01' },
                    { value: 'Giường 04', label: 'Giường 04' },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lý do chuyển phòng</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white min-h-[80px]"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-200 transition">
            Đóng
          </button>
          <button
            onClick={() => onConfirm({ buildingName: building, roomCode: room, bedCode: bed, reason })}
            disabled={!isFormValid}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Gửi yêu cầu
          </button>
        </div>
      </div>
    </div>
  )
}
