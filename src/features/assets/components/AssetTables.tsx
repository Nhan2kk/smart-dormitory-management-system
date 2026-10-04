import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort } from '../../../common/types'
import type { AssetRecord } from '../../../common/types/asset.type'
import type { BedRecord } from '../../../common/types/room.type'

export type ManagedBed = BedRecord & {
  bedCode: string
  roomId: string
  buildingName: string
  roomCode: string
  bedType: 'single' | 'bunk'
  bedLevel: 'top' | 'bottom' | 'none'
  studentId?: string
}

type StatusDisplay = { label: string; cls: string }
type Paging = {
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function AssetTable({
  assets,
  isLoading,
  onSelect,
  conditionMap,
  statusMap,
  sort,
  onSortChange,
  ...pagination
}: Paging & {
  assets: AssetRecord[]
  isLoading: boolean
  onSelect: (asset: AssetRecord) => void
  conditionMap: Record<AssetRecord['condition'], StatusDisplay>
  statusMap: Record<AssetRecord['status'], StatusDisplay>
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}) {
  const { t } = useTranslation()
  const columns: DataTableColumn<AssetRecord>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, index) => (pagination.currentPage - 1) * pagination.pageSize + index + 1,
      showColumnMenu: false,
      sortable: false,
      hideOnCard: true,
    },
    {
      key: 'code',
      header: t('facilities.assets.addModal.code'),
      sortKey: 'code',
      width: 170,
      mobileRole: 'title',
      render: (asset) => <span className="text-app font-semibold">{asset.code}</span>,
    },
    {
      key: 'name',
      header: t('facilities.assets.addModal.name'),
      sortKey: 'name',
      width: 200,
      render: (asset) => asset.name,
    },
    {
      key: 'type',
      header: t('facilities.assets.addModal.type'),
      sortKey: 'type',
      width: 180,
      render: (asset) => asset.type,
    },
    {
      key: 'location',
      header: t('facilities.assets.detailModal.location'),
      sortable: false,
      width: 190,
      render: (asset) =>
        asset.buildingName
          ? `${asset.buildingName} - ${asset.roomCode}`
          : t('facilities.assets.detailModal.general'),
    },
    {
      key: 'condition',
      dataColumn: 'status',
      header: t('facilities.assets.detailModal.condition'),
      sortKey: 'condition',
      width: 160,
      render: (asset) => (
        <span className={`status-badge ${conditionMap[asset.condition]?.cls || ''}`}>
          {conditionMap[asset.condition]?.label || asset.condition}
        </span>
      ),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('facilities.assets.detailModal.status'),
      sortKey: 'status',
      width: 170,
      render: (asset) => (
        <span className={`status-badge ${statusMap[asset.status]?.cls || ''}`}>
          {statusMap[asset.status]?.label || asset.status}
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
      render: (asset) => (
        <button
          type="button"
          onClick={() => onSelect(asset)}
          className="text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium hover:bg-primary/10"
          aria-label={`${t('common.view')} ${asset.name}`}
        >
          <Eye size={15} /> {t('common.view')}
        </button>
      ),
    },
  ]
  return (
    <DataTable
      rows={assets}
      columns={columns}
      getRowKey={(asset) => asset.id}
      isLoading={isLoading}
      loadingContent={t('facilities.floors.loading')}
      emptyContent={t('facilities.floors.noResults')}
      pagination={pagination}
      tableId="facility-assets"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
      }}
    />
  )
}

export function BedTable({
  beds,
  onSelect,
  statusMap,
  ...pagination
}: Omit<Paging, 'totalItems'> & {
  beds: ManagedBed[]
  onSelect: (bed: ManagedBed) => void
  statusMap: Record<string, StatusDisplay>
}) {
  const { t } = useTranslation()
  const columns: DataTableColumn<ManagedBed>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, index) => index + 1,
      showColumnMenu: false,
      sortable: false,
      hideOnCard: true,
    },
    {
      key: 'bedCode',
      header: t('facilities.assets.bedModal.bedCode'),
      sortValue: (bed) => bed.bedCode,
      width: 190,
      mobileRole: 'title',
      render: (bed) => <span className="text-app font-semibold">{bed.bedCode}</span>,
    },
    {
      key: 'roomLocation',
      header: t('facilities.assets.bedModal.roomLocation'),
      sortValue: (bed) => `${bed.buildingName} ${bed.roomCode}`,
      width: 220,
      render: (bed) => `${bed.buildingName} - ${bed.roomCode}`,
    },
    {
      key: 'bedType',
      header: t('facilities.assets.bedModal.bedType'),
      sortValue: (bed) => `${bed.bedType} ${bed.bedLevel}`,
      width: 200,
      render: (bed) =>
        bed.bedType === 'bunk'
          ? `${t('facilities.assets.bedModal.level')} ${
              bed.bedLevel === 'top'
                ? t('facilities.assets.bedModal.levelTop')
                : t('facilities.assets.bedModal.levelBottom')
            }`
          : t('facilities.assets.singleBed'),
    },
    {
      key: 'studentName',
      header: t('facilities.assets.bedModal.studentUsing'),
      sortValue: (bed) => bed.studentName ?? '',
      width: 220,
      render: (bed) =>
        bed.studentName ? (
          <span className="text-app font-medium">{bed.studentName}</span>
        ) : (
          <span className="text-app-muted italic">{t('facilities.assets.bedStatus.empty')}</span>
        ),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('facilities.assets.detailModal.status'),
      sortValue: (bed) => bed.status,
      width: 170,
      render: (bed) => (
        <span className={`status-badge ${statusMap[bed.status]?.cls || ''}`}>
          {statusMap[bed.status]?.label || bed.status}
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
      render: (bed) => (
        <button
          type="button"
          onClick={() => onSelect(bed)}
          className="text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium hover:bg-primary/10"
          aria-label={`${t('common.view')} ${bed.bedCode}`}
        >
          <Eye size={15} /> {t('common.view')}
        </button>
      ),
    },
  ]
  return (
    <DataTable
      rows={beds}
      columns={columns}
      getRowKey={(bed) => bed.id}
      emptyContent={t('facilities.floors.noResults')}
      pagination={pagination}
      tableId="facility-beds"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'client' },
      }}
    />
  )
}
