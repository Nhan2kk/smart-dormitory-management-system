import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort } from '../../../common/types'
import type { RoomRecord } from '../../../common/types/room.type'

type Props = {
  rooms: RoomRecord[]
  totalItems: number
  currentPage: number
  pageSize: number
  isLoading: boolean
  onSelect: (room: RoomRecord) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function RoomTable({
  rooms,
  totalItems,
  currentPage,
  pageSize,
  isLoading,
  onSelect,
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
      align: 'center',
      render: (room) => room.capacity,
    },
    {
      key: 'price',
      header: t('facilities.rooms.table.price'),
      sortKey: 'price',
      width: 170,
      render: (room) => `${new Intl.NumberFormat('vi-VN').format(room.price || 0)} đ`,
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
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('dataTable.actions'),
      width: 110,
      align: 'center',
      pinned: 'right',
      mobileSpan: 2,
      showColumnMenu: false,
      sortable: false,
      render: (room) => (
        <button
          type="button"
          onClick={() => onSelect(room)}
          className="text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium hover:bg-primary/10"
          aria-label={`${t('common.view')} ${room.code}`}
        >
          <Eye size={15} /> {t('common.view')}
        </button>
      ),
    },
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
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
    />
  )
}
