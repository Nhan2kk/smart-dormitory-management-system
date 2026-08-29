import { useTranslation } from 'react-i18next'
import type { DormFloor, DormRoom } from '../../../common/types'

interface RoomTableProps {
  floor: DormFloor | null
  rooms: DormRoom[]
  selectedRoom: DormRoom | null
  onSelectRoom: (room: DormRoom) => void
}

function StatusBadge({ status }: { status: DormRoom['status'] }) {
  const { t } = useTranslation()

  const config = {
    available: {
      label: t('dormRegistration.roomStatus.available'),
      cls: 'bg-surface-muted text-success ring-1 ring-success/40',
    },
    full: {
      label: t('dormRegistration.roomStatus.full'),
      cls: 'bg-danger/5 text-danger ring-1 ring-danger/40',
    },
    maintenance: {
      label: t('dormRegistration.roomStatus.maintenance'),
      cls: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
    },
  }

  const { label, cls } = config[status]
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-normal ${cls}`}>
      {label}
    </span>
  )
}

function formatPrice(amount: number): string {
  return amount.toLocaleString('vi-VN')
}

export function RoomTable({ floor, rooms, selectedRoom, onSelectRoom }: RoomTableProps) {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-sky/20 bg-surface p-5 shadow-sm">
      <h3 className="text-app mb-3 text-base font-bold">
        {floor
          ? `${t('dormRegistration.roomList')} - ${floor.name}`
          : t('dormRegistration.roomList')}
      </h3>

      {/* Table */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-app-border">
        {/* Header */}
        <div className="bg-surface-muted flex shrink-0 items-center border-b border-app-border">
          <div className="w-10 border-r border-app-border px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            #
          </div>
          <div className="w-12 border-r border-app-border px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            {t('dormRegistration.table.stt')}
          </div>
          <div className="w-20 border-r border-app-border px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            {t('dormRegistration.table.roomCode')}
          </div>
          <div className="w-12 border-r border-app-border px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            {t('dormRegistration.table.capacity')}
          </div>
          <div className="w-32 border-r border-app-border px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            {t('dormRegistration.table.pricePerMonth')}
          </div>
          <div className="flex-1 px-2.5 py-1.5 text-center text-xs font-semibold text-app-muted">
            {t('dormRegistration.table.status')}
          </div>
        </div>

        {/* Body */}
        <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto">
          {rooms.length === 0 ? (
            <div className="py-12 text-center text-sm text-app-muted">
              {t('dormRegistration.noRooms')}
            </div>
          ) : (
            rooms.map((room, idx) => {
              const isSelected = selectedRoom?.id === room.id
              const isDisabled = room.status === 'full' || room.status === 'maintenance'

              return (
                <div
                  key={room.id}
                  onClick={() => !isDisabled && onSelectRoom(room)}
                  className={`flex items-center border-b border-app-border transition-colors ${
                    isSelected
                      ? 'bg-sky/10'
                      : isDisabled
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex w-10 items-center justify-center border-r border-app-border px-2.5 py-3">
                    <div
                      className={`h-4 w-4 rounded-sm border transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary'
                          : 'border-app-border bg-surface-muted'
                      }`}
                    >
                      {isSelected && (
                        <svg viewBox="0 0 16 16" className="h-4 w-4 text-on-primary">
                          <path
                            fill="currentColor"
                            d="M6.5 11.5L3 8l1-1 2.5 2.5L12 4l1 1z"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                  <div className="w-12 border-r border-app-border px-2.5 py-3 text-center text-xs text-app-muted">
                    {idx + 1}
                  </div>
                  <div className="w-20 border-r border-app-border px-2.5 py-3 text-center text-xs text-app-muted">
                    {room.code}
                  </div>
                  <div className="w-12 border-r border-app-border px-2.5 py-3 text-center text-xs text-app-muted">
                    {room.capacity}
                  </div>
                  <div className="w-32 border-r border-app-border px-2.5 py-3 text-center text-xs text-app-muted">
                    {formatPrice(room.pricePerMonth)}
                  </div>
                  <div className="flex flex-1 items-center justify-center px-2.5 py-3">
                    <StatusBadge status={room.status} />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-success" />
          <span className="text-xs text-app-muted">
            {t('dormRegistration.legend.available')}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-danger" />
          <span className="text-xs text-app-muted">{t('dormRegistration.legend.full')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-gray" />
          <span className="text-xs text-app-muted">
            {t('dormRegistration.legend.maintenance')}
          </span>
        </div>
      </div>
    </div>
  )
}
