import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomTransferRequest } from '../../../common/types'
import { STATUS_CLASS } from '../constants'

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
}

export function RoomTransferRequestsTable({
  requests,
  totalItems,
  isLoading,
  layoutScope,
  page,
  pageSize,
  locale,
  onSelect,
  onPageChange,
  onPageSizeChange,
}: RoomTransferRequestsTableProps) {
  const { t } = useTranslation()
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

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
      header: t('roomTransfer.table.requestId'),
      width: 170,
      pinned: 'left',
      cellClassName: 'text-app font-semibold',
      render: (request) => request.id,
    },
    {
      key: 'student',
      header: t('roomTransfer.table.student'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-app font-semibold">{request.studentName}</p>
          <p className="text-app-muted mt-0.5">{request.studentCode}</p>
        </>
      ),
    },
    {
      key: 'currentRoom',
      header: t('roomTransfer.table.currentRoom'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.currentLocation.room} · {request.currentLocation.floor}
          </p>
          <p className="text-app-muted mt-0.5">{request.currentLocation.bed}</p>
        </>
      ),
    },
    {
      key: 'desiredRoom',
      header: t('roomTransfer.table.desiredRoom'),
      minWidth: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.desiredLocation.room} · {request.desiredLocation.floor}
          </p>
          <p className="text-app-muted mt-0.5">{request.desiredLocation.bed}</p>
        </>
      ),
    },
    {
      key: 'submittedAt',
      header: t('roomTransfer.table.submittedAt'),
      minWidth: 170,
      render: (request) => formatDateTime(request.submittedAt),
    },
    {
      key: 'status',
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
      }}
      onRowClick={(request) => onSelect(request.id)}
      mobileGridColumns={3}
      pagination={{ currentPage: page, pageSize, totalItems, onPageChange, onPageSizeChange }}
    />
  )
}
