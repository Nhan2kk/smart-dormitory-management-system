import { Eye, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable, PriceSourceBadge } from '../../../common/components'
import type { DataTableColumn, DataTableSort } from '../../../common/types'
import type { RoomRecord } from '../../../common/types/room.type'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

type Props = {
  selection?: {
    selectedKeys: (string | number)[]
    onChange: (keys: (string | number)[]) => void
  }
  rooms: RoomRecord[]
  totalItems: number
  currentPage: number
  pageSize: number
  isLoading: boolean
  onSelect: (room: RoomRecord) => void
  /** Mở danh sách sinh viên đang ở phòng. */
  onShowResidents: (room: RoomRecord) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function RoomTable({
  selection,
  rooms,
  totalItems,
  currentPage,
  pageSize,
  isLoading,
  onSelect,
  onShowResidents,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
}: Props) {
  const { t } = useTranslation()
  const statusClasses: Record<RoomRecord['status'], string> = {
    active: 'bg-primary/10 text-primary ring-1 ring-primary/30',
    empty: 'bg-success/10 text-success ring-1 ring-success/30',
    maintenance: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
  }
  const columns: DataTableColumn<RoomRecord>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('facilities.floors.table.index'),
      render: (_, index) => (currentPage - 1) * pageSize + index + 1,
      showColumnMenu: false,
      sortable: false,
      hideOnCard: true,
    },
    {
      key: 'code',
      header: t('facilities.rooms.addModal.roomCode'),
      sortKey: 'code',
      width: 130,
      mobileRole: 'title',
      render: (room) => <span className="text-primary font-semibold">{room.code}</span>,
    },
    {
      key: 'type',
      header: t('facilities.rooms.detailPanel.roomName'),
      sortKey: 'type',
      width: 170,
      render: (room) => room.type,
    },
    {
      key: 'capacity',
      header: t('facilities.rooms.detailPanel.bedCount'),
      sortKey: 'capacity',
      width: 110,
      align: 'right',
      render: (room) => room.capacity,
    },
    {
      // Sĩ số = sinh viên đang ở (giường OCCUPIED); đặt chỗ, chờ nhận phòng không tính.
      key: 'occupants',
      sortKey: 'occupants',
      header: t('facilities.rooms.table.occupants'),
      width: 140,
      align: 'center',
      render: (room) => (
        <span
          className={
            room.occupants >= room.capacity && room.capacity > 0
              ? 'text-danger font-semibold'
              : 'text-app font-medium'
          }
        >
          {room.occupants}/{room.capacity}
        </span>
      ),
    },
    {
      key: 'price',
      align: 'right',
      header: moneyHeader(t('facilities.rooms.table.price')),
      sortKey: 'price',
      width: 170,
      exportValue: (room) => room.price || 0,
      exportType: 'number',
      render: (room) => (
        <div className="flex flex-col items-end gap-0.5">
          <span>{formatAmount(room.price || 0)}</span>
          <PriceSourceBadge source={room.priceSource} />
        </div>
      ),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('facilities.rooms.detailPanel.status'),
      sortKey: 'status',
      width: 150,
      align: 'center',
      render: (room) => (
        <span className={`status-badge ${statusClasses[room.status]}`}>
          {t(`facilities.rooms.${room.status === 'empty' ? 'emptyBeds' : room.status}`)}
        </span>
      ),
    },
    createActionsColumn<RoomRecord>({
      header: t('dataTable.actions'),
      getActions: (room) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(room) },
        {
          key: 'residents',
          label: t('facilities.rooms.residents.action'),
          icon: Users,
          onClick: () => onShowResidents(room),
        },
      ],
    }),
  ]
  return (
    <DataTable
      rows={rooms}
      columns={columns}
      getRowKey={(room) => room.id}
      isLoading={isLoading}
      loadingContent={t('facilities.floors.loading')}
      emptyContent={t('facilities.floors.noResults')}
      pagination={{ currentPage, pageSize, totalItems, onPageChange, onPageSizeChange }}
      tableId="facility-rooms"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        selection: selection
          ? {
              ...selection,
              enabled: true,
              type: 'checkbox',
              showToolbar: false,
            }
          : undefined,
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
    />
  )
}
