import { BedDouble } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DataTableColumn, DormFloor, DormRoom } from '../../../common/types'
import { Pagination, ResponsiveTable } from '../../../common/components'

interface RoomTableProps {
  floor: DormFloor | null
  rooms: DormRoom[]
  selectedRoom: DormRoom | null
  onSelectRoom: (room: DormRoom) => void
  onUnavailableRoom: (status: Exclude<DormRoom['status'], 'available'>) => void
}

const PAGE_SIZE = 20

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

export function RoomTable({
  floor,
  rooms,
  selectedRoom,
  onSelectRoom,
  onUnavailableRoom,
}: RoomTableProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const pageCount = Math.max(1, Math.ceil(rooms.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const visibleRooms = rooms.slice((safePage - 1) * pageSize, safePage * pageSize)

  const columns: DataTableColumn<DormRoom>[] = [
    {
      key: 'select',
      header: <span className="sr-only">{t('dormRegistration.table.select')}</span>,
      align: 'center',
      hideOnCard: true,
      render: (room) => (
        <input
          type="radio"
          name="dorm-room-selection"
          checked={selectedRoom?.id === room.id}
          readOnly
          aria-label={`${t('dormRegistration.selectRoom')} ${room.code}`}
          className="border-app-border h-4 w-4 accent-primary"
        />
      ),
    },
    {
      key: 'stt',
      header: t('dormRegistration.table.stt'),
      dataColumn: 'index',
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_room, index) => (safePage - 1) * pageSize + index + 1,
    },
    {
      key: 'roomCode',
      header: t('dormRegistration.table.roomCode'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (room) => (
        <div>
          <span>{room.code}</span>
          {room.roomTypeName && <p className="text-xs text-app-muted">{room.roomTypeName}</p>}
        </div>
      ),
    },
    {
      key: 'capacity',
      header: t('dormRegistration.table.capacity'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (room) => room.capacity,
    },
    {
      key: 'status',
      header: t('dormRegistration.table.status'),
      dataColumn: 'status',
      align: 'center',
      render: (room) => <StatusBadge status={room.status} />,
    },
  ]

  // Card mobile: ô số thứ tự + tên phòng + trạng thái ở một hàng, số giường ở hàng dưới —
  // gọn hơn layout card tự sinh (mỗi cột một dòng riêng).
  const renderRoomCard = (room: DormRoom, index: number) => (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3">
        <span className="soft-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg font-semibold">
          {(safePage - 1) * pageSize + index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-app-muted text-xs">{t('dormRegistration.table.roomCode')}</p>
          <p className="text-app truncate text-base font-semibold">{room.code}</p>
          {room.roomTypeName && <p className="text-xs text-app-muted">{room.roomTypeName}</p>}
        </div>
        <StatusBadge status={room.status} />
      </div>
      <div className="border-app-border text-app-muted flex items-center gap-2 border-t pt-2.5">
        <BedDouble size={15} className="shrink-0" />
        <span className="text-xs">{t('dormRegistration.table.capacity')}</span>
        <strong className="text-app ml-auto">{room.capacity}</strong>
      </div>
    </div>
  )

  const handleRoomClick = (room: DormRoom) => {
    const isDisabled = room.status === 'full' || room.status === 'maintenance'
    if (isDisabled) onUnavailableRoom(room.status as 'full' | 'maintenance')
    else onSelectRoom(room)
  }

  return (
    <div className="border-app-border bg-surface flex flex-col rounded-lg border p-4 shadow-sm xl:min-h-0 xl:flex-1">
      <h3 className="text-app mb-3 text-sm font-semibold">
        {floor
          ? `${t('dormRegistration.roomList')} - ${floor.name}`
          : t('dormRegistration.roomList')}
      </h3>

      {/* Table */}
      <div className="border-app-border/50 flex flex-col rounded-md border xl:min-h-0 xl:flex-1 xl:overflow-hidden">
        <div className="app-scrollbar overflow-auto p-2 md:p-0 xl:min-h-0 xl:flex-1">
          <ResponsiveTable
            columns={columns}
            rows={visibleRooms}
            getRowKey={(room) => room.id}
            onRowClick={handleRoomClick}
            isRowSelected={(room) => selectedRoom?.id === room.id}
            rowClassName={(room) =>
              room.status === 'full' || room.status === 'maintenance' ? 'bg-surface-muted/50' : ''
            }
            minWidth={412}
            renderCard={renderRoomCard}
            emptyContent={t('dormRegistration.noRooms')}
          />
        </div>
      </div>

      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-3">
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
      </div>
      <div className="mt-3">
        <Pagination
          currentPage={safePage}
          totalItems={rooms.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  )
}
