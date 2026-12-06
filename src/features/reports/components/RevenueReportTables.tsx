import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RevenueCategory } from '../../../common/types'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

export type RevenueTopRoom = { room: string; building: string; amount: number }

export type RevenueCategoryRow = {
  category: RevenueCategory
  amount: number
  ratio: number
  change: number
}

export function RevenueTopRoomsTable({
  rows,
  displayBuilding,
}: {
  rows: RevenueTopRoom[]
  displayBuilding: (value: string) => string
}) {
  const { t } = useTranslation()
  const columns: DataTableColumn<RevenueTopRoom>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      render: (_item, index) => index + 1,
    },
    {
      key: 'room',
      header: t('revenueReport.table.room'),
      align: 'left',
      mobileRole: 'title',
      cellClassName: 'font-semibold',
      render: (item) => item.room,
    },
    {
      key: 'building',
      header: t('revenueReport.table.building'),
      align: 'left',
      render: (item) => displayBuilding(item.building),
    },
    {
      key: 'amount',
      header: moneyHeader(t('revenueReport.table.amount')),
      align: 'right',
      cellClassName: 'text-primary font-semibold tabular-nums',
      render: (item) => formatAmount(item.amount),
    },
  ]

  return (
    <DataTable
      tableId="reports.revenue-top-rooms"
      rows={rows}
      columns={columns}
      getRowKey={(item) => item.room}
      pagination={false}
      columnTools={false}
    />
  )
}

export function RevenueCategoryTable({ rows }: { rows: RevenueCategoryRow[] }) {
  const { t } = useTranslation()
  const columns: DataTableColumn<RevenueCategoryRow>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      render: (_item, index) => index + 1,
    },
    {
      key: 'category',
      header: t('revenueReport.table.category'),
      mobileRole: 'title',
      render: (item) => t(`revenueReport.categories.${item.category}`),
    },
    {
      key: 'amount',
      header: moneyHeader(t('revenueReport.table.amount')),
      align: 'right',
      cellClassName: 'text-primary font-semibold tabular-nums',
      render: (item) => formatAmount(item.amount),
    },
    {
      key: 'ratio',
      header: t('revenueReport.table.ratio'),
      align: 'right',
      render: (item) => `${item.ratio.toFixed(1)}%`,
    },
    {
      key: 'change',
      header: t('revenueReport.table.change'),
      align: 'center',
      render: (item) => (
        <span className={item.change >= 0 ? 'text-success' : 'text-danger'}>
          {item.change >= 0 ? '↑' : '↓'} {Math.abs(item.change)}%
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="reports.revenue-category"
      rows={rows}
      columns={columns}
      getRowKey={(item) => item.category}
      pagination={false}
      columnTools={false}
      minWidth={450}
    />
  )
}
