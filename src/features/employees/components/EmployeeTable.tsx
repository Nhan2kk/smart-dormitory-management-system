import { Eye, KeyRound, Pencil, ShieldCheck, Trash2, UserRoundCog } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort } from '../../../common/types'
import type { Employee } from '../api/employee.api'

type Props = {
  employees: Employee[]
  currentPage: number
  pageSize: number
  totalItems: number
  isLoading: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  onView: (employee: Employee) => void
  onEdit: (employee: Employee) => void
  onChangeStatus: (employee: Employee) => void
  onResetPassword: (employee: Employee) => void
  onPermissions: (employee: Employee) => void
  onDelete: (employee: Employee) => void
}

const STATUS_CLASSES: Record<Employee['status'], string> = {
  active: 'bg-success/10 text-success ring-1 ring-success/30',
  inactive: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
}

export function EmployeeTable({
  employees,
  currentPage,
  pageSize,
  totalItems,
  isLoading,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  onView,
  onEdit,
  onChangeStatus,
  onResetPassword,
  onPermissions,
  onDelete,
}: Props) {
  const { t } = useTranslation()
  const columns: DataTableColumn<Employee>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      align: 'center',
      hideOnCard: true,
      render: (_row, index) => (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: 'code',
      sortKey: 'code',
      header: t('employees.code'),
      width: 145,
      mobileRole: 'subtitle',
      render: (row) => <span className="text-primary font-semibold">{row.employeeCode}</span>,
    },
    {
      key: 'name',
      sortKey: 'name',
      header: t('employees.fullName'),
      width: 220,
      mobileRole: 'title',
      render: (row) => (
        <div className="min-w-0">
          <p className="text-app truncate font-semibold">{row.fullName}</p>
          <p className="text-app-muted mt-0.5 truncate text-xs">{row.username}</p>
        </div>
      ),
    },
    {
      key: 'role',
      sortKey: 'role',
      header: t('employees.role'),
      width: 160,
      align: 'center',
      render: (row) => (
        <span
          className={`status-badge ${row.role === 'ADMIN' ? 'bg-primary/10 text-primary ring-1 ring-primary/30' : 'bg-surface-muted text-app-muted ring-1 ring-app-border'}`}
        >
          {t(`employees.${row.role}`)}
        </span>
      ),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('employees.status'),
      width: 160,
      align: 'center',
      render: (row) => (
        <span className={`status-badge ${STATUS_CLASSES[row.status]}`}>
          {t(`employees.${row.status}`)}
        </span>
      ),
    },
    createActionsColumn<Employee>({
      header: t('dataTable.actions'),
      getActions: (employee) => [
        { key: 'detail', label: t('common.view'), icon: Eye, onClick: () => onView(employee) },
        { key: 'edit', label: t('common.edit'), icon: Pencil, onClick: () => onEdit(employee) },
        {
          key: 'status',
          label: t('employees.changeStatus'),
          icon: UserRoundCog,
          onClick: () => onChangeStatus(employee),
        },
        {
          key: 'password',
          label: t('employees.resetPassword'),
          icon: KeyRound,
          onClick: () => onResetPassword(employee),
        },
        ...(employee.role === 'EMPLOYEE'
          ? [
              {
                key: 'permissions',
                label: t('employees.permissions'),
                icon: ShieldCheck,
                onClick: () => onPermissions(employee),
              },
            ]
          : []),
        {
          key: 'delete',
          label: t('common.delete'),
          icon: Trash2,
          onClick: () => onDelete(employee),
        },
      ],
    }),
  ]
  return (
    <DataTable
      rows={employees}
      columns={columns}
      getRowKey={(row) => row.id}
      isLoading={isLoading}
      loadingContent={t('common.loading')}
      emptyContent={t('employees.noResults')}
      tableId="employees"
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
      pagination={{
        currentPage,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
        pageSizeOptions: [10, 20, 50, 100],
      }}
    />
  )
}
