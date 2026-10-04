import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, SupportMaintenanceRequest } from '../../../common/types'
import { BILL_STATUS_CLASS, PRIORITY_CLASS, STATUS_CLASS } from '../constants'

type SupportMaintenanceTableProps = {
  requests: SupportMaintenanceRequest[]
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

export function SupportMaintenanceTable({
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
}: SupportMaintenanceTableProps) {
  const { t } = useTranslation()
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))

  const columns: DataTableColumn<SupportMaintenanceRequest>[] = [
    {
      key: 'index',
      header: t('supportMaintenance.table.index'),
      width: 64,
      pinned: 'left',
      align: 'center',
      dataColumn: 'index',
      render: (_request, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'requestId',
      header: t('supportMaintenance.table.requestId'),
      width: 170,
      pinned: 'left',
      cellClassName: 'text-app font-semibold',
      render: (request) => request.id,
    },
    {
      key: 'title',
      header: t('supportMaintenance.table.title'),
      minWidth: 155,
      cellClassName: 'text-app font-medium',
      render: (request) => request.title,
    },
    {
      key: 'issueType',
      header: t('supportMaintenance.table.issueType'),
      minWidth: 135,
      render: (request) => t(`supportMaintenance.issueType.${request.issueType}`),
    },
    {
      key: 'location',
      header: t('supportMaintenance.table.location'),
      minWidth: 150,
      cellClassName: 'text-app',
      render: (request) => `${request.building} · ${request.room}`,
    },
    {
      key: 'sender',
      header: t('supportMaintenance.table.sender'),
      minWidth: 175,
      render: (request) => (
        <>
          <span className="text-app block font-medium">{request.studentName}</span>
          <span className="text-app-muted block">{request.studentCode}</span>
        </>
      ),
    },
    {
      key: 'submittedAt',
      header: t('supportMaintenance.table.submittedAt'),
      minWidth: 165,
      cellClassName: 'text-app',
      render: (request) => formatDate(request.submittedAt),
    },
    {
      key: 'priority',
      header: t('supportMaintenance.table.priority'),
      minWidth: 110,
      align: 'center',
      dataColumn: 'priority',
      render: (request) => (
        <span className={`${PRIORITY_CLASS[request.priority]} status-badge`}>
          {t(`supportMaintenance.priority.${request.priority}`)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('supportMaintenance.table.status'),
      minWidth: 130,
      align: 'center',
      dataColumn: 'status',
      render: (request) => (
        <span className={`${STATUS_CLASS[request.status]} status-badge`}>
          {t(`supportMaintenance.status.${request.status}`)}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: t('supportMaintenance.table.paymentStatus'),
      minWidth: 160,
      align: 'center',
      render: (request) =>
        request.bill ? (
          <span className={`${BILL_STATUS_CLASS[request.bill.status]} status-badge`}>
            {t(`bills.status.${request.bill.status}`)}
          </span>
        ) : (
          <span className="text-app-muted">—</span>
        ),
    },
  ]

  return (
    <DataTable
      tableId="support-maintenance.list"
      rows={requests}
      columns={columns}
      getRowKey={(request) => request.id}
      isLoading={isLoading}
      emptyContent={t('supportMaintenance.table.noResults')}
      minWidth={1280}
      onRowClick={(request) => onSelect(request.id)}
      isRowSelected={(request) => selectedId === request.id}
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
