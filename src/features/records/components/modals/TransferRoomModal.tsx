import { X } from 'lucide-react'
import { useState } from 'react'
import type { ResidencyRecord } from '../../../../common/types'
import { Dropdown } from '../../../../common/components'

interface Props {
  record: ResidencyRecord
  onClose: () => void
  onConfirm: (data: {
    buildingName: string
    roomCode: string
    bedCode: string
    reason: string
  }) => void
}

export function TransferRoomModal({ record, onClose, onConfirm }: Props) {
  const [building, setBuilding] = useState('')
  const [room, setRoom] = useState('')
  const [bed, setBed] = useState('')
  const [reason, setReason] = useState('')

  const isFormValid = building && room && bed

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="text-[18px] font-semibold text-app">Yêu cầu Chuyển phòng</p>
          <button
            onClick={onClose}
            className="rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-app-border bg-surface-muted p-4 text-[13px] text-app flex justify-between items-center">
            <div>
              <div className="text-[13px] text-app-muted font-semibold mb-1 uppercase tracking-wide">
                Phòng hiện tại
              </div>
              <div className="font-semibold text-sm text-app">
                {record.roomCode} - {record.buildingName}
              </div>
              <div className="text-app-muted">{record.bedCode}</div>
            </div>
            <div className="text-[22px] text-app-muted">→</div>
            <div className="text-right">
              <div className="text-[13px] text-primary font-semibold mb-1 uppercase tracking-wide">
                Phòng mới
              </div>
              <div className="font-semibold text-sm text-primary">
                {room ? `${room} - ${building}` : 'Chưa chọn'}
              </div>
              <div className="text-primary">{bed || 'Chưa chọn'}</div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-app">Chọn vị trí mới</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                  Tòa nhà
                </label>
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
                <label className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                  Phòng
                </label>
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
                <label className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
                  Giường trống
                </label>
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
            <label className="text-[13px] font-semibold text-app-muted uppercase tracking-wide">
              Lý do chuyển phòng
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do..."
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
            onClick={() =>
              onConfirm({ buildingName: building, roomCode: room, bedCode: bed, reason })
            }
            disabled={!isFormValid}
            className="px-5 py-2 rounded-xl text-[13px] font-semibold text-on-primary bg-primary hover:bg-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Gửi yêu cầu
          </button>
        </div>
      </div>
    </div>
  )
}
