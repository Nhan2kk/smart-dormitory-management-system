import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DormFloor, DormRoom } from '../../../common/types'

interface RoomTableProps {
  floor: DormFloor | null
  rooms: DormRoom[]
  selectedRoom: DormRoom | null
  onSelectRoom: (room: DormRoom) => void
  onUnavailableRoom: (status: Exclude<DormRoom['status'], 'available'>) => void
}

const PAGE_SIZE = 10

function StatusBadge({ status }: { status: DormRoom['status'] }) {
  const { t } = useTranslation()

  const config = {
    available: {
      label: t('dormRegistration.roomStatus.available'),
      cls: 'border-success bg-success/10 text-success',
    },
    full: {
      label: t('dormRegistration.roomStatus.full'),
      cls: 'border-danger bg-danger/10 text-danger',
    },
    maintenance: {
      label: t('dormRegistration.roomStatus.maintenance'),
      cls: 'border-app-border bg-surface-muted/10 text-app-muted',
    },
  }

  const { label, cls } = config[status]
  return <span className={`status-badge border text-[13px] ${cls}`}>{label}</span>
}

function formatPrice(amount: number): string {
  return amount.toLocaleString('vi-VN')
}

export function RoomTable({
  floor,
  rooms,
  selectedRoom,
  onSelectRoom,
  onUnavailableRoom,
}: RoomTableProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(rooms.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const visibleRooms = rooms.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col rounded-lg border p-4 shadow-sm">
      <h3 className="text-app mb-3 text-sm font-semibold">
        {floor
          ? `${t('dormRegistration.roomList')} - ${floor.name}`
          : t('dormRegistration.roomList')}
      </h3>

      {/* Table */}
      <div className="border-app-border/50 flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
        {/* Header */}
        <div className="bg-secondary/10 border-app-border/50 flex shrink-0 items-center border-b">
          <div className="border-app-border/50 w-10 border-r px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
            <span className="sr-only">{t('dormRegistration.table.select')}</span>
          </div>
          <div className="border-app-border/50 w-12 border-r px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
            {t('dormRegistration.table.stt')}
          </div>
          <div className="border-app-border/50 w-20 border-r px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
            {t('dormRegistration.table.roomCode')}
          </div>
          <div className="border-app-border/50 w-12 border-r px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
            {t('dormRegistration.table.capacity')}
          </div>
          <div className="border-app-border/50 w-32 border-r px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
            {t('dormRegistration.table.pricePerMonth')}
          </div>
          <div className="flex-1 px-2.5 py-1.5 text-center text-[13px] font-semibold text-app-muted">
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
            visibleRooms.map((room, idx) => {
              const isSelected = selectedRoom?.id === room.id
              const isDisabled = room.status === 'full' || room.status === 'maintenance'

              return (
                <div
                  key={room.id}
                  onClick={() => {
                    if (isDisabled) onUnavailableRoom(room.status as 'full' | 'maintenance')
                    else onSelectRoom(room)
                  }}
                  className={`border-app-border/50 flex items-center border-b transition-colors ${
                    isSelected
                      ? 'bg-secondary/20'
                      : isDisabled
                        ? 'bg-surface-muted/50 cursor-not-allowed'
                        : 'cursor-pointer hover:bg-secondary/10'
                  }`}
                >
                  <div className="border-app-border/50 flex w-10 items-center justify-center border-r px-2.5 py-2">
                    <input
                      type="radio"
                      name="dorm-room-selection"
                      checked={isSelected}
                      readOnly
                      aria-label={`${t('dormRegistration.selectRoom')} ${room.code}`}
                      className="border-app-border h-4 w-4 accent-primary"
                    />
                  </div>
                  <div className="border-app-border/50 text-app-muted w-12 border-r px-2.5 py-2 text-center text-[13px]">
                    {(safePage - 1) * PAGE_SIZE + idx + 1}
                  </div>
                  <div className="border-app-border/50 text-app-muted w-20 border-r px-2.5 py-2 text-center text-[13px]">
                    {room.code}
                  </div>
                  <div className="border-app-border/50 text-app-muted w-12 border-r px-2.5 py-2 text-center text-[13px]">
                    {room.capacity}
                  </div>
                  <div className="border-app-border/50 text-app-muted w-32 border-r px-2.5 py-2 text-center text-[13px]">
                    {formatPrice(room.pricePerMonth)}
                  </div>
                  <div className="flex flex-1 items-center justify-center px-2.5 py-2">
                    <StatusBadge status={room.status} />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-app-muted text-[13px]">
              {t('dormRegistration.legend.available')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="bg-danger h-1.5 w-1.5 rounded-full" />
            <span className="text-app-muted text-[13px]">{t('dormRegistration.legend.full')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="bg-surface-muted h-1.5 w-1.5 rounded-full" />
            <span className="text-app-muted text-[13px]">
              {t('dormRegistration.legend.maintenance')}
            </span>
          </div>
        </div>

        <nav className="flex shrink-0 items-center gap-1" aria-label={t('common.pagination')}>
          <button
            type="button"
            aria-label={t('common.previousPage')}
            disabled={safePage === 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="border-app-border text-app-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
          >
            <ChevronLeft size={15} />
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              aria-current={safePage === pageNumber ? 'page' : undefined}
              onClick={() => setPage(pageNumber)}
              className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 font-semibold ${
                safePage === pageNumber
                  ? 'bg-primary text-on-primary'
                  : 'text-app-muted hover:bg-surface-muted'
              }`}
            >
              {pageNumber}
            </button>
          ))}
          <button
            type="button"
            aria-label={t('common.nextPage')}
            disabled={safePage === pageCount}
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
            className="border-app-border text-app-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
          >
            <ChevronRight size={15} />
          </button>
        </nav>
      </div>
    </div>
  )
}
