import { Eye, MoreVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomCheckoutRequest } from '../../../common/types'
import { CHECKOUT_STATUS_CLASS } from '../constants'

type RoomCheckoutRequestsTableProps = {
  items: RoomCheckoutRequest[]
  isLoading: boolean
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  selectedRows: string[]
  onSelectedRowsChange: (ids: string[]) => void
  selectedId: string
  onSelect: (id: string) => void
  formatDate: (value: string) => string
  formatDateTime: (value: string) => string
}

export function RoomCheckoutRequestsTable({
  items,
  isLoading,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  selectedRows,
  onSelectedRowsChange,
  selectedId,
  onSelect,
  formatDate,
  formatDateTime,
}: RoomCheckoutRequestsTableProps) {
  const { t } = useTranslation()

  const columns: DataTableColumn<RoomCheckoutRequest>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('roomCheckout.table.index'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_request, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'id',
      header: t('roomCheckout.table.requestId'),
      width: 150,
      mobileRole: 'subtitle',
      cellClassName: 'text-app font-semibold',
      render: (request) => request.id,
    },
    {
      key: 'student',
      header: t('roomCheckout.table.student'),
      width: 200,
      mobileRole: 'title',
      render: (request) => (
        <>
          <p className="text-app font-semibold">{request.studentName}</p>
          <p className="text-app-muted mt-0.5">{request.studentCode}</p>
        </>
      ),
    },
    {
      key: 'currentRoom',
      header: t('roomCheckout.table.currentRoom'),
      width: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.room} · {request.floor}
          </p>
          <p className="text-app-muted mt-0.5">{request.bed}</p>
        </>
      ),
    },
    {
      key: 'expectedDate',
      header: t('roomCheckout.table.expectedDate'),
      width: 130,
      cellClassName: 'text-app font-medium',
      render: (request) => formatDate(request.expectedCheckoutDate),
    },
    {
      key: 'submittedAt',
      header: t('roomCheckout.table.submittedAt'),
      width: 150,
      cellClassName: 'text-app',
      render: (request) => formatDateTime(request.submittedAt),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('roomCheckout.table.status'),
      align: 'center',
      width: 150,
      render: (request) => (
        <span className={`${CHECKOUT_STATUS_CLASS[request.status]} status-badge`}>
          {t(`roomCheckout.status.${request.status}`)}
        </span>
      ),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('roomCheckout.table.actions'),
      align: 'center',
      width: 100,
      hideOnCard: true,
      render: (request) => (
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            title={t('common.view')}
            aria-label={t('common.view')}
            onClick={() => onSelect(request.id)}
            className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            title={t('roomCheckout.moreActions')}
            aria-label={t('roomCheckout.moreActions')}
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
      tableId="room-checkout-requests.list"
      rows={items}
      columns={columns}
      getRowKey={(request) => request.id}
      isLoading={isLoading}
      emptyContent={t('roomCheckout.table.noResults')}
      onRowClick={(request) => onSelect(request.id)}
      isRowSelected={(request) => request.id === selectedId}
      mobileRowActionLabel={t('common.view')}
      pagination={{
        currentPage: page,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
      }}
      features={{
        selection: {
          enabled: true,
          type: 'checkbox',
          selectedKeys: selectedRows,
          onChange: (keys) => onSelectedRowsChange(keys.map(String)),
          showToolbar: false,
          preserveOnPageChange: true,
        },
      }}
    />
  )
}
