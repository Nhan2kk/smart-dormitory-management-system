import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, DataTablePagination, RoomReportEntry } from '../../../common/types'
import { ROOM_STATUS_CLASS } from '../constants'
import { roomTypeLabel } from '../utils'

type RoomReportTableProps = {
  rows: RoomReportEntry[]
  loading: boolean
  pagination: DataTablePagination
  displayBuilding: (value: string) => string
}

const occupancyRate = (row: RoomReportEntry) =>
  row.capacity === 0 ? 0 : (row.occupants / row.capacity) * 100

export function RoomReportTable({
  rows,
  loading,
  pagination,
  displayBuilding,
}: RoomReportTableProps) {
  const { t } = useTranslation()
  const sum = (pick: (row: RoomReportEntry) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)

  const columns: DataTableColumn<RoomReportEntry>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_row, index) => index + 1,
    },
    {
      key: 'building',
      header: t('roomReport.table.building'),
      align: 'center',
      width: 120,
      render: (row) => displayBuilding(row.building),
    },
    {
      key: 'floor',
      header: t('roomReport.table.floor'),
      align: 'center',
      width: 85,
      sortValue: (row) => row.floor,
      render: (row) => row.floor || '—',
    },
    {
      key: 'room',
      header: t('roomReport.table.room'),
      align: 'center',
      width: 105,
      mobileRole: 'title',
      cellClassName: 'text-app font-semibold',
      render: (row) => row.room,
    },
    {
      key: 'roomType',
      header: t('roomReport.table.roomType'),
      width: 150,
      render: (row) => roomTypeLabel(t, row.roomType),
    },
    {
      key: 'capacity',
      header: t('roomReport.table.capacity'),
      align: 'center',
      width: 100,
      sortValue: (row) => row.capacity,
      render: (row) => row.capacity,
    },
    {
      key: 'occupied',
      header: t('roomReport.table.occupied'),
      align: 'center',
      width: 95,
      sortValue: (row) => row.occupants,
      render: (row) => row.occupants,
    },
    {
      key: 'vacant',
      header: t('roomReport.table.vacant'),
      align: 'center',
      width: 105,
      sortValue: (row) => Math.max(0, row.capacity - row.occupants),
      render: (row) => Math.max(0, row.capacity - row.occupants),
    },
    {
      key: 'occupancy',
      header: t('roomReport.table.occupancy'),
      width: 190,
      sortValue: occupancyRate,
      render: (row) => {
        const rate = occupancyRate(row)
        return (
          <div className="flex items-center gap-2">
            <div className="bg-surface-muted h-2 flex-1 overflow-hidden rounded-full">
              <div className="bg-success h-full rounded-full" style={{ width: `${rate}%` }} />
            </div>
            <span className="w-12 text-right">{rate.toFixed(0)}%</span>
          </div>
        )
      },
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('roomReport.table.status'),
      align: 'center',
      width: 135,
      render: (row) => (
        <span className={`${ROOM_STATUS_CLASS[row.status]} status-badge`}>
          {t(`roomReport.status.${row.status}`)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="reports.rooms"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      isLoading={loading}
      emptyContent={t('roomReport.table.empty')}
      pagination={pagination}
      summaryRow={{
        building: t('common.total'),
        capacity: sum((row) => row.capacity),
        occupied: sum((row) => row.occupants),
        vacant: sum((row) => Math.max(0, row.capacity - row.occupants)),
      }}
    />
  )
}
