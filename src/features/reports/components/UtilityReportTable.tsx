import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  DataTablePagination,
  UtilityRoomReading,
} from '../../../common/types'
import { electricityChange, electricityUsage, totalCost, waterUsage } from '../utils'
import { moneyHeader } from '../../../common/utils/money'

type UtilityReportTableProps = {
  rows: UtilityRoomReading[]
  loading: boolean
  pagination: DataTablePagination
  formatNumber: (value: number) => string
  displayBuilding: (value: string) => string
}

const STATUS_CLASS: Record<UtilityRoomReading['paymentStatus'], string> = {
  paid: 'soft-success',
  unpaid: 'soft-warning',
  overdue: 'soft-danger',
}

export function UtilityReportTable({
  rows,
  loading,
  pagination,
  formatNumber,
  displayBuilding,
}: UtilityReportTableProps) {
  const { t } = useTranslation()
  const formatReading = (value: number | null) => (value === null ? '—' : formatNumber(value))
  const sum = (pick: (row: UtilityRoomReading) => number) =>
    formatNumber(rows.reduce((total, row) => total + pick(row), 0))

  const columns: DataTableColumn<UtilityRoomReading>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_row, index) => index + 1,
    },
    {
      key: 'room',
      header: t('utilityReport.table.room'),
      align: 'left',
      width: 100,
      mobileRole: 'title',
      cellClassName: 'text-app font-semibold',
      render: (row) => row.room,
    },
    {
      key: 'building',
      header: t('utilityReport.table.building'),
      align: 'left',
      width: 100,
      render: (row) => displayBuilding(row.building),
    },
    {
      key: 'floor',
      header: t('utilityReport.table.floor'),
      align: 'left',
      width: 80,
      sortValue: (row) => row.floor,
      render: (row) => row.floor || '—',
    },
    {
      key: 'previousElectricity',
      header: t('utilityReport.table.previousElectricity'),
      align: 'right',
      width: 140,
      sortValue: (row) => row.previousElectricity ?? -1,
      render: (row) => formatReading(row.previousElectricity),
    },
    {
      key: 'currentElectricity',
      header: t('utilityReport.table.currentElectricity'),
      align: 'right',
      width: 140,
      sortValue: (row) => row.currentElectricity ?? -1,
      render: (row) => formatReading(row.currentElectricity),
    },
    {
      key: 'electricityUsage',
      header: t('utilityReport.table.electricityUsage'),
      align: 'right',
      width: 130,
      cellClassName: 'font-semibold',
      sortValue: electricityUsage,
      render: (row) => formatNumber(electricityUsage(row)),
    },
    {
      key: 'compared',
      header: t('utilityReport.table.compared'),
      align: 'center',
      width: 140,
      sortValue: (row) => electricityChange(row) ?? Number.NEGATIVE_INFINITY,
      render: (row) => {
        const change = electricityChange(row)
        if (change === null) return <span className="text-app-muted">—</span>
        return (
          <span
            className={
              Math.abs(change) >= 30
                ? 'text-danger'
                : change >= 0
                  ? 'text-success'
                  : 'text-app-muted'
            }
          >
            {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
          </span>
        )
      },
    },
    {
      key: 'previousWater',
      header: t('utilityReport.table.previousWater'),
      align: 'right',
      width: 140,
      sortValue: (row) => row.previousWater ?? -1,
      render: (row) => formatReading(row.previousWater),
    },
    {
      key: 'currentWater',
      header: t('utilityReport.table.currentWater'),
      align: 'right',
      width: 125,
      sortValue: (row) => row.currentWater ?? -1,
      render: (row) => formatReading(row.currentWater),
    },
    {
      key: 'waterUsage',
      header: t('utilityReport.table.waterUsage'),
      align: 'right',
      width: 140,
      cellClassName: 'font-semibold',
      sortValue: waterUsage,
      render: (row) => formatNumber(waterUsage(row)),
    },
    {
      key: 'amount',
      header: moneyHeader(t('utilityReport.table.amount')),
      align: 'right',
      width: 150,
      cellClassName: 'font-semibold',
      sortValue: totalCost,
      render: (row) => formatNumber(totalCost(row)),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('utilityReport.table.status'),
      align: 'center',
      width: 140,
      render: (row) => (
        <span className={`${STATUS_CLASS[row.paymentStatus]} status-badge`}>
          {t(`utilityReport.status.${row.paymentStatus}`)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="reports.utility"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      isLoading={loading}
      emptyContent={t('utilityReport.table.empty')}
      pagination={pagination}
      summaryRow={{
        room: t('common.total'),
        electricityUsage: sum(electricityUsage),
        waterUsage: sum(waterUsage),
        amount: `${sum(totalCost)} ${t('utilityReport.currency')}`,
      }}
    />
  )
}
