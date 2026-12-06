import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { createActionsColumn, DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  DataTableSort,
  SupportMaintenanceRequest,
} from '../../../common/types'
import { BILL_STATUS_CLASS, PRIORITY_CLASS, STATUS_CLASS } from '../constants'
import { formatDateTime } from '../../../common/utils/date'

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
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function SupportMaintenanceTable({
  requests,
  totalItems,
  isLoading,
  selectedId,
  page,
  pageSize,
  onSelect,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
}: SupportMaintenanceTableProps) {
  const { t } = useTranslation()
  const formatDate = (value: string) => formatDateTime(new Date(value))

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
      sortKey: 'requestId',
      header: t('supportMaintenance.table.requestId'),
      width: 170,
      pinned: 'left',
      cellClassName: 'text-app font-semibold',
      render: (request) => request.id,
    },
    {
      key: 'title',
      sortKey: 'title',
      header: t('supportMaintenance.table.title'),
      minWidth: 200,
      // Tiêu đề dài xuống dòng (tối đa 2 dòng) thay vì kéo bảng phải cuộn ngang.
      cellClassName: 'text-app font-medium whitespace-normal',
      render: (request) => (
        <span className="line-clamp-2" title={request.title}>
          {request.title}
        </span>
      ),
    },
    {
      key: 'issueType',
      sortKey: 'issueType',
      header: t('supportMaintenance.table.issueType'),
      minWidth: 135,
      render: (request) => t(`supportMaintenance.issueType.${request.issueType}`),
    },
    {
      key: 'location',
      sortKey: 'location',
      header: t('supportMaintenance.table.location'),
      minWidth: 150,
      cellClassName: 'text-app',
      render: (request) => `${request.building} · ${request.room}`,
    },
    {
      key: 'sender',
      sortKey: 'sender',
      header: t('supportMaintenance.table.sender'),
      minWidth: 175,
      render: (request) => (
        <>
          <span className="text-primary block font-medium">{request.studentCode}</span>
          <span className="text-app block">{request.studentName}</span>
        </>
      ),
    },
    {
      key: 'submittedAt',
      sortKey: 'submittedAt',
      header: t('supportMaintenance.table.submittedAt'),
      align: 'center',
      minWidth: 165,
      cellClassName: 'text-app',
      render: (request) => formatDate(request.submittedAt),
    },
    {
      key: 'priority',
      sortKey: 'priority',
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
      sortKey: 'status',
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
      sortKey: 'paymentStatus',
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
    createActionsColumn<SupportMaintenanceRequest>({
      header: t('common.actions'),
      getActions: (request) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(request.id) },
      ],
    }),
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
      isRowSelected={(request) => selectedId === request.id}
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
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
