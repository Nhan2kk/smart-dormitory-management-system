import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  DataTablePagination,
  OccupancyBuildingSummary,
} from '../../../common/types'

type OccupancyReportTableProps = {
  rows: OccupancyBuildingSummary[]
  loading: boolean
  pagination: DataTablePagination
  formatNumber: (value: number) => string
  displayBuilding: (value: string) => string
}

const changeOf = (item: OccupancyBuildingSummary) =>
  item.previousRate === null ? null : Number((item.occupancyRate - item.previousRate).toFixed(1))

export function OccupancyReportTable({
  rows,
  loading,
  pagination,
  formatNumber,
  displayBuilding,
}: OccupancyReportTableProps) {
  const { t } = useTranslation()
  const total = (key: 'totalRooms' | 'totalBeds' | 'occupiedBeds' | 'vacantBeds') =>
    formatNumber(rows.reduce((sum, item) => sum + item[key], 0))

  const columns: DataTableColumn<OccupancyBuildingSummary>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_item, index) => index + 1,
    },
    {
      key: 'building',
      header: t('occupancyReport.table.building'),
      width: 150,
      mobileRole: 'title',
      cellClassName: 'text-app font-semibold',
      render: (item) => displayBuilding(item.building),
    },
    {
      key: 'totalRooms',
      header: t('occupancyReport.table.totalRooms'),
      align: 'center',
      width: 130,
      sortValue: (item) => item.totalRooms,
      render: (item) => formatNumber(item.totalRooms),
    },
    {
      key: 'totalBeds',
      header: t('occupancyReport.table.totalBeds'),
      align: 'center',
      width: 130,
      sortValue: (item) => item.totalBeds,
      render: (item) => formatNumber(item.totalBeds),
    },
    {
      key: 'occupied',
      header: t('occupancyReport.table.occupied'),
      align: 'center',
      width: 140,
      sortValue: (item) => item.occupiedBeds,
      render: (item) => formatNumber(item.occupiedBeds),
    },
    {
      key: 'vacant',
      header: t('occupancyReport.table.vacant'),
      align: 'center',
      width: 130,
      sortValue: (item) => item.vacantBeds,
      render: (item) => formatNumber(item.vacantBeds),
    },
    {
      key: 'occupancy',
      header: t('occupancyReport.table.occupancy'),
      align: 'center',
      width: 140,
      cellClassName: 'font-semibold',
      sortValue: (item) => item.occupancyRate,
      render: (item) => `${item.occupancyRate}%`,
    },
    {
      key: 'compared',
      header: t('occupancyReport.table.compared'),
      align: 'center',
      width: 170,
      sortValue: changeOf,
      render: (item) => {
        const change = changeOf(item)
        if (change === null) return <span className="text-app-muted">—</span>
        return (
          <span className={change >= 0 ? 'text-success' : 'text-danger'}>
            {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
          </span>
        )
      },
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('occupancyReport.table.status'),
      align: 'center',
      width: 150,
      render: (item) => {
        const healthy = item.occupancyRate >= 75
        return (
          <span className={`${healthy ? 'soft-success' : 'soft-warning'} status-badge`}>
            {t(healthy ? 'occupancyReport.status.normal' : 'occupancyReport.status.attention')}
          </span>
        )
      },
    },
  ]

  return (
    <DataTable
      tableId="reports.occupancy"
      rows={rows}
      columns={columns}
      getRowKey={(item) => item.building}
      isLoading={loading}
      pagination={pagination}
      summaryRow={{
        building: t('common.total'),
        totalRooms: total('totalRooms'),
        totalBeds: total('totalBeds'),
        occupied: total('occupiedBeds'),
        vacant: total('vacantBeds'),
      }}
    />
  )
}
