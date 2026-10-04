import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { BuildingRecord, DataTableColumn, DataTableSort } from '../../../common/types'

type Props = {
  buildings: BuildingRecord[]
  totalItems: number
  currentPage: number
  pageSize: number
  isLoading: boolean
  onSelect: (building: BuildingRecord) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function BuildingTable({
  buildings,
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
  const columns: DataTableColumn<BuildingRecord>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('facilities.buildings.table.index'),
      render: (_, index) => (currentPage - 1) * pageSize + index + 1,
      showColumnMenu: false,
      sortable: false,
      hideOnCard: true,
    },
    {
      key: 'name',
      header: t('facilities.buildings.table.building'),
      sortKey: 'name',
      width: 190,
      mobileRole: 'title',
      render: (building) => (
        <div className="flex items-center gap-2.5">
          <span className="bg-primary text-on-primary flex size-8 shrink-0 items-center justify-center rounded-lg font-bold">
            {building.name.charAt(0)}
          </span>
          <span className="text-app font-semibold">{building.name}</span>
        </div>
      ),
    },
    {
      key: 'floors',
      header: t('facilities.buildings.table.floors'),
      sortable: false,
      width: 110,
      render: (building) => (
        <span className="bg-surface-muted text-app-muted rounded-md px-2 py-0.5 font-bold">
          {building.floors}
        </span>
      ),
    },
    {
      key: 'rooms',
      header: t('facilities.buildings.table.rooms'),
      sortable: false,
      width: 110,
      render: (building) => building.rooms,
    },
    {
      key: 'occupancyRate',
      header: t('facilities.buildings.table.occupancyRate'),
      sortable: false,
      width: 210,
      render: (building) => (
        <div>
          <div className="flex items-center gap-2">
            <div className="bg-surface-muted h-1.5 w-24 overflow-hidden rounded-full">
              <div
                className="bg-primary h-1.5 rounded-full"
                style={{ width: `${building.occupancyRate}%` }}
              />
            </div>
            <span className="text-app-muted font-semibold">{building.occupancyRate}%</span>
          </div>
          <p className="text-app-muted mt-0.5">
            {building.occupiedRooms}/{building.rooms}{' '}
            {t('facilities.buildings.detailPanel.rooms').toLowerCase()}
          </p>
        </div>
      ),
    },
    {
      key: 'baseRoomPrice',
      header: t('facilities.buildings.table.basePrice'),
      sortKey: 'baseRoomPrice',
      width: 170,
      render: (building) => `${new Intl.NumberFormat('vi-VN').format(building.baseRoomPrice)} đ`,
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('facilities.buildings.table.status'),
      sortKey: 'status',
      width: 130,
      render: (building) => (
        <span
          className={`status-badge ${
            building.status === 'active'
              ? 'bg-success/10 text-success ring-1 ring-success/30'
              : 'bg-surface-muted text-app-muted ring-1 ring-app-border'
          }`}
        >
          {t(`facilities.buildings.${building.status === 'active' ? 'active' : 'inactive'}`)}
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
      render: (building) => (
        <button
          type="button"
          onClick={() => onSelect(building)}
          className="text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium hover:bg-primary/10"
          aria-label={`${t('common.view')} ${building.name}`}
        >
          <Eye size={15} /> {t('common.view')}
        </button>
      ),
    },
  ]

  return (
    <DataTable
      rows={buildings}
      columns={columns}
      getRowKey={(building) => building.id}
      isLoading={isLoading}
      loadingContent={t('facilities.buildings.loading')}
      emptyContent={t('facilities.buildings.noResults')}
      pagination={{ currentPage, pageSize, totalItems, onPageChange, onPageSizeChange }}
      tableId="facility-buildings"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
    />
  )
}
