import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { BuildingRecord, DataTableColumn, DataTableSort } from '../../../common/types'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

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

const GENDER_CLASSES: Record<string, string> = {
  male: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
  female: 'bg-danger/10 text-danger ring-1 ring-danger/30',
  mixed: 'bg-primary/10 text-primary ring-1 ring-primary/30',
  none: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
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
      render: (building) => <span className="text-app font-semibold">{building.name}</span>,
    },
    {
      key: 'floors',
      align: 'right',
      sortKey: 'floors',
      header: t('facilities.buildings.table.floors'),
      width: 110,
      render: (building) => (
        <span className="bg-surface-muted text-app-muted rounded-md px-2 py-0.5 font-bold">
          {building.floors}
        </span>
      ),
    },
    {
      key: 'rooms',
      align: 'right',
      sortKey: 'rooms',
      header: t('facilities.buildings.table.rooms'),
      width: 110,
      render: (building) => building.rooms,
    },
    {
      key: 'gender',
      sortKey: 'gender',
      align: 'center',
      header: t('facilities.buildings.table.gender'),
      width: 170,
      render: (building) => (
        <span className={`status-badge ${GENDER_CLASSES[building.genderSummary ?? 'none']}`}>
          {t(`facilities.buildings.gender.${building.genderSummary ?? 'none'}`)}
        </span>
      ),
    },
    {
      key: 'occupancyRate',
      sortKey: 'occupancyRate',
      header: t('facilities.buildings.table.occupancyRate'),
      width: 210,
      render: (building) => (
        <div className="mx-auto flex w-full max-w-48 flex-col gap-1.5 py-1">
          <div className="flex items-center justify-between gap-3">
            <div className="bg-surface-muted h-1.5 min-w-0 flex-1 overflow-hidden rounded-full">
              <div
                className="bg-primary h-1.5 rounded-full"
                style={{ width: `${building.occupancyRate}%` }}
              />
            </div>
            <span className="text-app-muted shrink-0 font-semibold tabular-nums">
              {building.occupancyRate}%
            </span>
          </div>
          <p className="text-app-muted text-xs tabular-nums">
            {building.occupiedRooms}/{building.rooms}{' '}
            {t('facilities.buildings.detailPanel.rooms').toLowerCase()}
          </p>
        </div>
      ),
    },
    {
      key: 'baseRoomPrice',
      align: 'right',
      header: moneyHeader(t('facilities.buildings.table.basePrice')),
      sortKey: 'baseRoomPrice',
      width: 170,
      render: (building) => formatAmount(building.baseRoomPrice),
    },
    {
      key: 'status',
      align: 'center',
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
    createActionsColumn<BuildingRecord>({
      header: t('dataTable.actions'),
      getActions: (building) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(building) },
      ],
    }),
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
