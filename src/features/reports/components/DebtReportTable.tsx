import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, DataTablePagination, DebtReportEntry } from '../../../common/types'
import { formatDate } from '../../../common/utils/date'
import { DEBT_STATUS_CLASS } from '../constants'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

type DebtReportTableProps = {
  rows: DebtReportEntry[]
  loading: boolean
  pagination: DataTablePagination
}

export function DebtReportTable({ rows, loading, pagination }: DebtReportTableProps) {
  const { t } = useTranslation()

  const columns: DataTableColumn<DebtReportEntry>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_row, index) => index + 1,
    },
    {
      key: 'studentCode',
      header: t('debtReport.table.studentCode'),
      align: 'left',
      width: 120,
      mobileRole: 'subtitle',
      cellClassName: 'font-semibold',
      render: (row) => row.studentCode,
    },
    {
      key: 'student',
      header: t('debtReport.table.student'),
      width: 180,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'room',
      header: t('debtReport.table.room'),
      align: 'left',
      width: 100,
      render: (row) => row.room,
    },
    {
      key: 'category',
      header: t('debtReport.table.category'),
      width: 150,
      sortValue: (row) => t(`revenueReport.categories.${row.category}`),
      render: (row) => t(`revenueReport.categories.${row.category}`),
    },
    {
      key: 'amount',
      header: moneyHeader(t('debtReport.table.amount')),
      align: 'right',
      width: 140,
      cellClassName: 'font-semibold',
      sortValue: (row) => row.amount,
      render: (row) => formatAmount(row.amount),
    },
    {
      key: 'issuedDate',
      header: t('debtReport.table.issuedDate'),
      align: 'center',
      width: 130,
      sortValue: (row) => row.issuedDate,
      render: (row) => formatDate(row.issuedDate),
    },
    {
      key: 'dueDate',
      header: t('debtReport.table.dueDate'),
      align: 'center',
      width: 130,
      sortValue: (row) => row.dueDate ?? '',
      render: (row) => formatDate(row.dueDate),
    },
    {
      key: 'overdue',
      header: t('debtReport.table.overdue'),
      align: 'center',
      width: 110,
      sortValue: (row) => row.overdueDays,
      render: (row) => (
        <span className={row.overdueDays > 0 ? 'text-danger' : 'text-app-muted'}>
          {row.overdueDays > 0 ? t('debtReport.overdueDays', { count: row.overdueDays }) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('debtReport.table.status'),
      align: 'center',
      width: 140,
      render: (row) => (
        <span className={`${DEBT_STATUS_CLASS[row.status]} status-badge`}>
          {t(`debtReport.status.${row.status}`)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="reports.debt"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      isLoading={loading}
      emptyContent={t('debtReport.table.empty')}
      pagination={pagination}
      summaryRow={{
        student: t('common.total'),
        amount: formatAmount(rows.reduce((total, row) => total + row.amount, 0)),
      }}
    />
  )
}
