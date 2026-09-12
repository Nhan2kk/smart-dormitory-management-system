import { Eye, MoreVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomTransferRequest } from '../../../common/types'
import { STATUS_CLASS } from '../constants'

type RoomTransferRequestsTableProps = {
  requests: RoomTransferRequest[]
  totalItems: number
  isLoading: boolean
  selectedId: string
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
  selectedId,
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
      align: 'center',
      dataColumn: 'index',
      render: (_request, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'requestId',
      header: t('roomTransfer.table.requestId'),
      minWidth: 140,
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
    {
      key: 'actions',
      header: t('roomTransfer.table.actions'),
      width: 110,
      align: 'center',
      render: (request) => (
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            title={t('common.view')}
            aria-label={t('common.view')}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(request.id)
            }}
            className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            title={t('roomTransfer.moreActions')}
            aria-label={t('roomTransfer.moreActions')}
            onClick={(event) => event.stopPropagation()}
            className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
          >
            <MoreVertical size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      rows={requests}
      columns={columns}
      getRowKey={(request) => request.id}
      isLoading={isLoading}
      emptyContent={t('roomTransfer.table.noResults')}
      minWidth={800}
      onRowClick={(request) => onSelect(request.id)}
      isRowSelected={(request) => selectedId === request.id}
      pagination={{ currentPage: page, pageSize, totalItems, onPageChange, onPageSizeChange }}
    />
  )
}
