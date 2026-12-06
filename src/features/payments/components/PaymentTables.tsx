import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type {
  Bill,
  DataTableColumn,
  DataTablePagination,
  DataTableServerSorting,
  ManagedPaymentStatus,
  PaymentTransaction,
  Receivable,
} from '../../../common/types'
import { BILL_STATUS_CLASS, PAYMENT_STATUS_CLASS } from '../constants'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

type ServerTableProps<T> = {
  rows: T[]
  isLoading: boolean
  pagination: DataTablePagination
  sorting: DataTableServerSorting
  dateTime: (value: string) => string
}

const dash = (value: string | null | undefined) => value || '—'

function StatusBadge({ status }: { status: ManagedPaymentStatus }) {
  const { t } = useTranslation()
  return (
    <span className={`status-badge ${PAYMENT_STATUS_CLASS[status]}`}>
      {t(`paymentManagement.status.${status}`)}
    </span>
  )
}

function rowNumber(pagination: DataTablePagination, index: number) {
  return ((pagination.currentPage ?? 1) - 1) * (pagination.pageSize ?? 0) + index + 1
}

export function ReceivablesTable({
  rows,
  isLoading,
  pagination,
  sorting,
  dateTime,
}: ServerTableProps<Receivable>) {
  const { t } = useTranslation()
  const columns: DataTableColumn<Receivable>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => rowNumber(pagination, index),
    },
    {
      key: 'code',
      sortKey: 'code',
      header: t('paymentManagement.table.code'),
      width: 150,
      render: (row) => <span className="font-medium">{row.code}</span>,
    },
    {
      key: 'studentCode',
      sortKey: 'studentCode',
      header: t('paymentManagement.table.studentCode'),
      width: 110,
      mobileRole: 'subtitle',
      render: (row) => dash(row.studentCode),
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('paymentManagement.table.student'),
      width: 170,
      mobileRole: 'title',
      render: (row) => dash(row.studentName),
    },
    {
      key: 'room',
      sortKey: 'room',
      header: t('paymentManagement.table.room'),
      align: 'left',
      width: 90,
      render: (row) => (row.building ? `${dash(row.room)} · ${row.building}` : dash(row.room)),
    },
    {
      key: 'charge',
      sortKey: 'charge',
      header: t('paymentManagement.table.charge'),
      width: 170,
      render: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
    },
    {
      key: 'amount',
      sortKey: 'amount',
      header: moneyHeader(t('paymentManagement.table.amount')),
      align: 'right',
      width: 120,
      render: (row) => formatAmount(row.amount),
    },
    {
      key: 'collected',
      sortKey: 'collected',
      header: moneyHeader(t('paymentManagement.table.collected')),
      align: 'right',
      width: 120,
      render: (row) => formatAmount(row.collected),
    },
    {
      key: 'remaining',
      sortKey: 'remaining',
      header: moneyHeader(t('paymentManagement.table.remaining')),
      align: 'right',
      width: 120,
      render: (row) => formatAmount(row.amount - row.collected),
    },
    {
      key: 'dueDate',
      sortKey: 'dueDate',
      header: t('paymentManagement.table.dueDate'),
      align: 'center',
      width: 140,
      render: (row) => (row.dueDate ? dateTime(row.dueDate) : '—'),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ]

  return (
    <DataTable
      tableId="payments.receivables"
      rows={rows}
      columns={columns}
      getRowKey={(row) => `${row.sourceType}-${row.id}`}
      isLoading={isLoading}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
      features={{ sorting: { enabled: true, mode: 'server', ...sorting } }}
    />
  )
}

export function TransactionsTable({
  rows,
  isLoading,
  pagination,
  sorting,
  dateTime,
}: ServerTableProps<PaymentTransaction>) {
  const { t } = useTranslation()
  const columns: DataTableColumn<PaymentTransaction>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => rowNumber(pagination, index),
    },
    {
      key: 'transactionCode',
      sortKey: 'transactionCode',
      header: t('paymentManagement.table.transactionCode'),
      width: 140,
      mobileRole: 'subtitle',
      render: (row) => <span className="font-medium">{row.transactionCode}</span>,
    },
    {
      key: 'time',
      sortKey: 'time',
      header: t('paymentManagement.table.time'),
      align: 'center',
      width: 140,
      render: (row) => (row.paidAt ? dateTime(row.paidAt) : '—'),
    },
    {
      key: 'studentCode',
      sortKey: 'studentCode',
      header: t('paymentManagement.table.studentCode'),
      width: 110,
      render: (row) => dash(row.studentCode),
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('paymentManagement.table.student'),
      width: 170,
      mobileRole: 'title',
      render: (row) => dash(row.studentName),
    },
    {
      key: 'room',
      sortKey: 'room',
      header: t('paymentManagement.table.room'),
      align: 'left',
      width: 90,
      render: (row) => (row.building ? `${dash(row.room)} · ${row.building}` : dash(row.room)),
    },
    {
      key: 'charge',
      sortKey: 'charge',
      header: t('paymentManagement.table.charge'),
      width: 170,
      render: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
    },
    {
      key: 'amount',
      sortKey: 'amount',
      header: moneyHeader(t('paymentManagement.table.amount')),
      align: 'right',
      width: 120,
      render: (row) => formatAmount(row.amount),
    },
    {
      key: 'method',
      sortKey: 'method',
      header: t('paymentManagement.table.method'),
      width: 130,
      render: (row) => t(`paymentManagement.methods.${row.method}`),
    },
    {
      key: 'reference',
      sortKey: 'reference',
      header: t('paymentManagement.table.reference'),
      width: 140,
      render: (row) => dash(row.referenceCode),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: () => <StatusBadge status="paid" />,
    },
  ]

  return (
    <DataTable
      tableId="payments.transactions"
      rows={rows}
      columns={columns}
      getRowKey={(row) => `${row.sourceType}-${row.id}`}
      isLoading={isLoading}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
      features={{ sorting: { enabled: true, mode: 'server', ...sorting } }}
    />
  )
}

export function BillsTable({
  rows,
  isLoading,
  pagination,
  sorting,
  dateTime,
}: {
  rows: Bill[]
  isLoading: boolean
  pagination: DataTablePagination
  sorting: DataTableServerSorting
  dateTime: (value: string) => string
}) {
  const { t } = useTranslation()
  const currentPage = pagination.currentPage ?? 1
  const pageSize = pagination.pageSize ?? rows.length
  const columns: DataTableColumn<Bill>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('bills.table.index'),
      align: 'center',
      render: (_row, index) => (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: 'id',
      sortKey: 'id',
      header: t('bills.table.id'),
      width: 130,
      mobileRole: 'subtitle',
      render: (row) => row.id,
    },
    {
      key: 'billType',
      sortKey: 'billType',
      header: t('bills.table.billType'),
      width: 150,
      render: (row) => t(`bills.type.${row.billType}`),
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('bills.table.student'),
      width: 160,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'studentCode',
      sortKey: 'studentCode',
      header: t('bills.table.studentCode'),
      width: 120,
      render: (row) => row.studentCode,
    },
    {
      key: 'title',
      sortKey: 'title',
      header: t('bills.table.title'),
      width: 260,
      render: (row) => row.title,
    },
    {
      key: 'amount',
      sortKey: 'amount',
      header: moneyHeader(t('bills.table.amount')),
      align: 'right',
      width: 120,
      render: (row) => formatAmount(row.amount),
    },
    {
      key: 'date',
      sortKey: 'date',
      header: t('bills.table.date'),
      align: 'center',
      width: 150,
      render: (row) => dateTime(row.paidAt ?? row.createdAt),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('bills.table.status'),
      align: 'center',
      width: 130,
      render: (row) => (
        <span className={`status-badge ${BILL_STATUS_CLASS[row.status]}`}>
          {t(`bills.status.${row.status}`)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="payments.bills"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      isLoading={isLoading}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
      features={{ sorting: { enabled: true, mode: 'server', ...sorting } }}
    />
  )
}
