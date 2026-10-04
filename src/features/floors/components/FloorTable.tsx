import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort, FloorRecord } from '../../../common/types'

type Props = {
  floors: FloorRecord[]
  totalItems: number
  currentPage: number
  pageSize: number
  isLoading: boolean
  onSelect: (floor: FloorRecord) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function FloorTable({
  floors,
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
  const statusLabels: Record<FloorRecord['status'], string> = {
    active: t('facilities.floors.active'),
    empty: t('facilities.floors.empty'),
    maintenance: t('facilities.floors.maintenance'),
    disabled: t('facilities.floors.disabled'),
  }
  const statusClasses: Record<FloorRecord['status'], string> = {
    active: 'bg-success/10 text-success ring-1 ring-success/30',
    empty: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
    maintenance: 'bg-warning/10 text-warning ring-1 ring-warning/30',
    disabled: 'bg-surface-muted text-app ring-1 ring-app-border',
  }
  const columns: DataTableColumn<FloorRecord>[] = [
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
      key: 'name',
      header: t('facilities.floors.table.floor'),
      sortKey: 'name',
      width: 130,
      mobileRole: 'title',
      render: (floor) => <span className="text-app font-semibold">{floor.name}</span>,
    },
    {
      key: 'symbol',
      header: t('facilities.floors.detailPanel.symbol'),
      sortKey: 'symbol',
      width: 110,
      render: (floor) => (
        <span className="bg-surface-muted text-app-muted rounded-md px-2 py-0.5 font-bold">
          {floor.symbol}
        </span>
      ),
    },
    {
      key: 'buildingName',
      header: t('facilities.floors.table.building'),
      sortable: false,
      width: 160,
      render: (floor) => floor.buildingName,
    },
    {
      key: 'rooms',
      header: t('facilities.floors.table.rooms'),
      sortable: false,
      width: 90,
      align: 'center',
      render: (floor) => floor.rooms,
    },
    {
      key: 'beds',
      header: t('facilities.floors.table.beds'),
      sortable: false,
      width: 90,
      align: 'center',
      render: (floor) => floor.beds,
    },
    {
      key: 'baseRoomPrice',
      header: t('facilities.floors.detailPanel.basePrice'),
      sortKey: 'baseRoomPrice',
      width: 170,
      render: (floor) => `${new Intl.NumberFormat('vi-VN').format(floor.baseRoomPrice || 0)} đ`,
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('facilities.floors.table.status'),
      sortKey: 'status',
      width: 140,
      render: (floor) => (
        <span className={`status-badge ${statusClasses[floor.status]}`}>
          {statusLabels[floor.status]}
        </span>
      ),
    },
    {
      key: 'template',
      header: t('facilities.floors.detailPanel.template'),
      sortKey: 'template',
      width: 160,
      render: (floor) => floor.template,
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
      render: (floor) => (
        <button
          type="button"
          onClick={() => onSelect(floor)}
          className="text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium hover:bg-primary/10"
          aria-label={`${t('common.view')} ${floor.name}`}
        >
          <Eye size={15} /> {t('common.view')}
        </button>
      ),
    },
  ]
  return (
    <DataTable
      rows={floors}
      columns={columns}
      getRowKey={(floor) => floor.id}
      isLoading={isLoading}
      loadingContent={t('facilities.floors.loading')}
      emptyContent={t('facilities.floors.noResults')}
      pagination={{ currentPage, pageSize, totalItems, onPageChange, onPageSizeChange }}
      tableId="facility-floors"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
    />
  )
}
