import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort, RoomCheckoutRequest } from '../../../common/types'
import { CHECKOUT_STATUS_CLASS } from '../constants'

type RoomCheckoutRequestsTableProps = {
  items: RoomCheckoutRequest[]
  isLoading: boolean
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  layoutScope: string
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
  sort,
  onSortChange,
  layoutScope,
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
      sortKey: 'id',
      header: t('roomCheckout.table.requestId'),
      width: 150,
      mobileRole: 'subtitle',
      cellClassName: 'text-app font-semibold',
      render: (request) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {request.id}
          {request.requestType === 'term_end' && (
            <span className="soft-warning status-badge">
              {t('roomCheckout.requestType.term_end')}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('roomCheckout.table.student'),
      width: 200,
      mobileRole: 'title',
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
      header: t('roomCheckout.table.currentRoom'),
      width: 170,
      render: (request) => (
        <>
          <p className="text-app font-medium">
            {request.room} · {request.floor}
          </p>
          <p className="text-app-muted mt-0.5">{t('common.bedValue', { code: request.bed })}</p>
        </>
      ),
    },
    {
      key: 'expectedDate',
      sortKey: 'expectedDate',
      header: t('roomCheckout.table.expectedDate'),
      align: 'center',
      width: 130,
      cellClassName: 'text-app font-medium',
      render: (request) => formatDate(request.expectedCheckoutDate),
    },
    {
      key: 'submittedAt',
      sortKey: 'submittedAt',
      header: t('roomCheckout.table.submittedAt'),
      align: 'center',
      width: 150,
      cellClassName: 'text-app',
      render: (request) => formatDateTime(request.submittedAt),
    },
    {
      key: 'status',
      sortKey: 'status',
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
    createActionsColumn<RoomCheckoutRequest>({
      header: t('roomCheckout.table.actions'),
      getActions: (request) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(request.id) },
      ],
    }),
  ]

  return (
    <DataTable
      tableId="room-checkout-requests.list"
      rows={items}
      columns={columns}
      getRowKey={(request) => request.id}
      isLoading={isLoading}
      emptyContent={t('roomCheckout.table.noResults')}
      minWidth={1100}
      layoutPersistence={{ mode: 'local', scopeKey: layoutScope }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
      mobileGridColumns={3}
      pagination={{
        currentPage: page,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
      }}
    />
  )
}
