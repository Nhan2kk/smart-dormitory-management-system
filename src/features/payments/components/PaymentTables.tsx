import { MoreVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type {
  Bill,
  DataTableColumn,
  DataTablePagination,
  ManagedPaymentStatus,
  PaymentInvoice,
  PaymentTransaction,
  Receivable,
} from '../../../common/types'
import { BILL_STATUS_CLASS, PAYMENT_STATUS_CLASS } from '../constants'

type ClientTableProps<T> = {
  rows: T[]
  pagination: DataTablePagination
  money: (value: number) => string
  onAction: () => void
}

type SelectableProps = {
  selectedIds: string[]
  onSelectedIdsChange: (ids: string[]) => void
}

function StatusBadge({ status }: { status: ManagedPaymentStatus }) {
  const { t } = useTranslation()
  return (
    <span className={`status-badge ${PAYMENT_STATUS_CLASS[status]}`}>
      {t(`paymentManagement.status.${status}`)}
    </span>
  )
}

function ActionButton({ onAction }: { onAction: () => void }) {
  const { t } = useTranslation()
  return (
    <PermissionGate permission={PERMISSIONS.BILL_MANAGE}>
      <button
        type="button"
        onClick={onAction}
        aria-label={t('paymentManagement.table.actions')}
        className="text-primary interactive-muted rounded-md p-1.5"
      >
        <MoreVertical size={17} />
      </button>
    </PermissionGate>
  )
}

function selectionFeature({ selectedIds, onSelectedIdsChange }: SelectableProps) {
  return {
    selection: {
      enabled: true,
      type: 'checkbox' as const,
      selectedKeys: selectedIds,
      onChange: (keys: (string | number)[]) => onSelectedIdsChange(keys.map(String)),
      showToolbar: false,
      preserveOnPageChange: true,
    },
  }
}

export function ReceivablesTable({
  rows,
  pagination,
  money,
  date,
  onAction,
  selectedIds,
  onSelectedIdsChange,
}: ClientTableProps<Receivable> & SelectableProps & { date: (value: string) => string }) {
  const { t } = useTranslation()
  const columns: DataTableColumn<Receivable>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'studentCode',
      header: t('paymentManagement.table.studentCode'),
      width: 110,
      mobileRole: 'subtitle',
      render: (row) => row.studentCode,
    },
    {
      key: 'student',
      header: t('paymentManagement.table.student'),
      width: 170,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'room',
      header: t('paymentManagement.table.room'),
      align: 'center',
      width: 80,
      render: (row) => row.room,
    },
    {
      key: 'charge',
      header: t('paymentManagement.table.charge'),
      width: 170,
      sortValue: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
      render: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
    },
    {
      key: 'amount',
      header: t('paymentManagement.table.amount'),
      align: 'right',
      width: 120,
      sortValue: (row) => row.amount,
      render: (row) => money(row.amount),
    },
    {
      key: 'collected',
      header: t('paymentManagement.table.collected'),
      align: 'right',
      width: 120,
      sortValue: (row) => row.collected,
      render: (row) => money(row.collected),
    },
    {
      key: 'remaining',
      header: t('paymentManagement.table.remaining'),
      align: 'right',
      width: 120,
      sortValue: (row) => row.amount - row.collected,
      render: (row) => money(row.amount - row.collected),
    },
    {
      key: 'dueDate',
      header: t('paymentManagement.table.dueDate'),
      align: 'center',
      width: 110,
      sortValue: (row) => row.dueDate,
      render: (row) => date(row.dueDate),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('paymentManagement.table.actions'),
      align: 'center',
      width: 80,
      hideOnCard: true,
      render: () => <ActionButton onAction={onAction} />,
    },
  ]

  return (
    <DataTable
      tableId="payments.receivables"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
      features={selectionFeature({ selectedIds, onSelectedIdsChange })}
    />
  )
}

export function TransactionsTable({
  rows,
  pagination,
  money,
  dateTime,
  onAction,
}: ClientTableProps<PaymentTransaction> & { dateTime: (value: string) => string }) {
  const { t } = useTranslation()
  const columns: DataTableColumn<PaymentTransaction>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'transactionCode',
      header: t('paymentManagement.table.transactionCode'),
      width: 130,
      mobileRole: 'subtitle',
      render: (row) => row.transactionCode,
    },
    {
      key: 'time',
      header: t('paymentManagement.table.time'),
      align: 'center',
      width: 140,
      sortValue: (row) => new Date(row.paidAt),
      render: (row) => dateTime(row.paidAt),
    },
    {
      key: 'studentCode',
      header: t('paymentManagement.table.studentCode'),
      width: 110,
      render: (row) => row.studentCode,
    },
    {
      key: 'student',
      header: t('paymentManagement.table.student'),
      width: 170,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'room',
      header: t('paymentManagement.table.room'),
      align: 'center',
      width: 80,
      render: (row) => row.room,
    },
    {
      key: 'charge',
      header: t('paymentManagement.table.charge'),
      width: 170,
      sortValue: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
      render: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
    },
    {
      key: 'amount',
      header: t('paymentManagement.table.amount'),
      align: 'right',
      width: 120,
      sortValue: (row) => row.amount,
      render: (row) => money(row.amount),
    },
    {
      key: 'method',
      header: t('paymentManagement.table.method'),
      width: 130,
      render: (row) => t(`paymentManagement.methods.${row.method}`),
    },
    {
      key: 'reference',
      header: t('paymentManagement.table.reference'),
      width: 130,
      render: (row) => row.referenceCode,
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: () => <StatusBadge status="paid" />,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('paymentManagement.table.actions'),
      align: 'center',
      width: 80,
      hideOnCard: true,
      render: () => <ActionButton onAction={onAction} />,
    },
  ]

  return (
    <DataTable
      tableId="payments.transactions"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
    />
  )
}

export function InvoicesTable({
  rows,
  pagination,
  money,
  date,
  onAction,
  selectedIds,
  onSelectedIdsChange,
}: ClientTableProps<PaymentInvoice> & SelectableProps & { date: (value: string) => string }) {
  const { t } = useTranslation()
  const columns: DataTableColumn<PaymentInvoice>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'invoiceCode',
      header: t('paymentManagement.table.invoiceCode'),
      width: 130,
      mobileRole: 'subtitle',
      render: (row) => row.invoiceCode,
    },
    {
      key: 'issuedAt',
      header: t('paymentManagement.table.issuedAt'),
      align: 'center',
      width: 110,
      sortValue: (row) => row.issuedAt,
      render: (row) => date(row.issuedAt),
    },
    {
      key: 'studentCode',
      header: t('paymentManagement.table.studentCode'),
      width: 110,
      render: (row) => row.studentCode,
    },
    {
      key: 'student',
      header: t('paymentManagement.table.student'),
      width: 170,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'room',
      header: t('paymentManagement.table.room'),
      align: 'center',
      width: 80,
      render: (row) => row.room,
    },
    {
      key: 'charge',
      header: t('paymentManagement.table.charge'),
      width: 170,
      sortValue: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
      render: (row) => t(`paymentManagement.chargeTypes.${row.chargeType}`),
    },
    {
      key: 'amount',
      header: t('paymentManagement.table.amount'),
      align: 'right',
      width: 120,
      sortValue: (row) => row.amount,
      render: (row) => money(row.amount),
    },
    {
      key: 'dueDate',
      header: t('paymentManagement.table.dueDate'),
      align: 'center',
      width: 110,
      sortValue: (row) => row.dueDate,
      render: (row) => date(row.dueDate),
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('paymentManagement.table.actions'),
      align: 'center',
      width: 80,
      hideOnCard: true,
      render: () => <ActionButton onAction={onAction} />,
    },
  ]

  return (
    <DataTable
      tableId="payments.invoices"
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      emptyContent={t('paymentManagement.empty')}
      pagination={pagination}
      features={selectionFeature({ selectedIds, onSelectedIdsChange })}
    />
  )
}

export function BillsTable({
  rows,
  isLoading,
  pagination,
  money,
  dateTime,
}: {
  rows: Bill[]
  isLoading: boolean
  pagination: DataTablePagination
  money: (value: number) => string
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
      header: t('bills.table.id'),
      width: 130,
      mobileRole: 'subtitle',
      render: (row) => row.id,
    },
    {
      key: 'billType',
      header: t('bills.table.billType'),
      width: 150,
      render: (row) => t(`bills.type.${row.billType}`),
    },
    {
      key: 'student',
      header: t('bills.table.student'),
      width: 160,
      mobileRole: 'title',
      render: (row) => row.studentName,
    },
    {
      key: 'studentCode',
      header: t('bills.table.studentCode'),
      width: 120,
      render: (row) => row.studentCode,
    },
    {
      key: 'title',
      header: t('bills.table.title'),
      width: 260,
      render: (row) => row.title,
    },
    {
      key: 'amount',
      header: t('bills.table.amount'),
      align: 'right',
      width: 120,
      render: (row) => money(row.amount),
    },
    {
      key: 'date',
      header: t('bills.table.date'),
      align: 'center',
      width: 150,
      render: (row) => dateTime(row.paidAt ?? row.createdAt),
    },
    {
      key: 'status',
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
    />
  )
}
