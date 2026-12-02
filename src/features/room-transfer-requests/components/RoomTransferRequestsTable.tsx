import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort, RoomTransferRequest } from '../../../common/types'
import { STATUS_CLASS } from '../constants'
import { formatDateTime } from '../../../common/utils/date'

type RoomTransferRequestsTableProps = {
  requests: RoomTransferRequest[]
  totalItems: number
  isLoading: boolean
  layoutScope: string
  page: number
  pageSize: number
  locale: string
  onSelect: (id: string) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function RoomTransferRequestsTable({
  requests,
  totalItems,
  isLoading,
  layoutScope,
  page,
  pageSize,
  onSelect,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
}: RoomTransferRequestsTableProps) {
  const { t } = useTranslation()

  const columns: DataTableColumn<RoomTransferRequest>[] = [
    {
      key: 'index',
      header: t('roomTransfer.table.index'),
      width: 64,
      pinned: 'left',
      align: 'center',
      dataColumn: 'index',
      render: (_request, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'requestId',
      sortKey: 'requestId',
      header: t('roomTransfer.table.requestId'),
      width: 170,
      pinned: 'left',
      cellClassName: 'text-app font-semibold',
      render: (request) => request.id,
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('roomTransfer.table.student'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-primary font-medium">{request.studentCode}</p>
          <p className="text-app mt-0.5">{request.studentName}</p>
        </>
      ),
    },
    {
      key: 'currentRoom',
      sortKey: 'currentRoom',
      header: t('roomTransfer.table.currentRoom'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.currentLocation.room} · {request.currentLocation.floor}
          </p>
          <p className="text-app-muted mt-0.5">
            {t('common.bedValue', { code: request.currentLocation.bed })}
          </p>
        </>
      ),
    },
    {
      key: 'desiredRoom',
      sortKey: 'desiredRoom',
      header: t('roomTransfer.table.desiredRoom'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.desiredLocation.room} · {request.desiredLocation.floor}
          </p>
          <p className="text-app-muted mt-0.5">
            {t('common.bedValue', { code: request.desiredLocation.bed })}
          </p>
        </>
      ),
    },
    {
      key: 'submittedAt',
      sortKey: 'submittedAt',
      header: t('roomTransfer.table.submittedAt'),
      align: 'center',
      minWidth: 170,
      render: (request) => formatDateTime(request.submittedAt),
    },
    {
      key: 'status',
      sortKey: 'status',
      header: t('roomTransfer.table.status'),
      minWidth: 130,
      align: 'center',
      dataColumn: 'status',
      render: (request) => (
        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
          {t(`roomTransfer.status.${request.status}`)}
        </span>
      ),
    },
    createActionsColumn<RoomTransferRequest>({
      header: t('common.actions'),
      getActions: (request) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(request.id) },
      ],
    }),
  ]

  return (
    <DataTable
      tableId="room-transfer-requests.list"
      rows={requests}
      columns={columns}
      getRowKey={(request) => request.id}
      isLoading={isLoading}
      emptyContent={t('roomTransfer.table.noResults')}
      minWidth={1000}
      layoutPersistence={{ mode: 'local', scopeKey: layoutScope }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
      mobileGridColumns={3}
      pagination={{ currentPage: page, pageSize, totalItems, onPageChange, onPageSizeChange }}
    />
  )
}
