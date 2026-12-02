import { KeyRound, Search, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn, DataTableSort } from '../../../common/types'
import type { UserAccessDto } from '../api/access-control.api'

const STAFF_ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Quản trị viên' },
  { value: 'EMPLOYEE', label: 'Nhân viên' },
]

type AccessControlUsersTableProps = {
  users: UserAccessDto[]
  userGroup: 'students' | 'staff'
  keyword: string
  page: number
  pageSize: number
  total: number
  onKeywordChange: (value: string) => void
  onUserGroupChange: (group: 'students' | 'staff') => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  onRoleChange: (user: UserAccessDto, role: string) => void
  onPermissions: (user: UserAccessDto) => void
  onStatusChange: (user: UserAccessDto) => void
}

export function AccessControlUsersTable({
  users,
  userGroup,
  keyword,
  page,
  pageSize,
  total,
  onKeywordChange,
  onUserGroupChange,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  onRoleChange,
  onPermissions,
  onStatusChange,
}: AccessControlUsersTableProps) {
  const { t } = useTranslation()
  const columns: DataTableColumn<UserAccessDto>[] = [
    {
      key: 'index',
      header: 'STT',
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_user, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'fullName',
      sortKey: 'fullName',
      header: 'Người dùng',
      minWidth: 190,
      cellClassName: 'whitespace-normal',
      render: (user) => (
        <>
          <span className="text-app block font-medium">{user.fullName}</span>
          <span className="text-app-muted">{user.email ?? '—'}</span>
        </>
      ),
    },
    {
      key: 'username',
      sortKey: 'username',
      header: 'Tài khoản',
      minWidth: 150,
      render: (user) => user.username,
    },
    {
      key: 'role',
      sortKey: 'role',
      header: 'Vai trò',
      minWidth: 155,
      render: (user) =>
        user.role === 'STUDENT' ? (
          <span className="text-app">Sinh viên</span>
        ) : (
          <Dropdown
            value={user.role}
            options={STAFF_ROLE_OPTIONS}
            onChange={(value) => onRoleChange(user, value)}
          />
        ),
    },
    {
      key: 'permissions',
      sortKey: 'permissions',
      header: 'Quyền hiệu lực',
      minWidth: 150,
      align: 'center',
      render: (user) => (
        <span className="inline-flex items-center gap-1">
          <KeyRound size={14} />
          {user.role === 'ADMIN' ? 'Toàn quyền' : `${user.permissionCodes.length} quyền`}
        </span>
      ),
    },
    {
      key: 'active',
      sortKey: 'active',
      header: 'Trạng thái',
      minWidth: 140,
      align: 'center',
      dataColumn: 'status',
      render: (user) => (
        <span className={`status-badge ${user.active ? 'soft-success' : 'soft-warning'}`}>
          {user.active ? 'Hoạt động' : 'Đã khóa'}
        </span>
      ),
    },
    createActionsColumn<UserAccessDto>({
      header: t('dataTable.actions'),
      getActions: (user) => [
        {
          key: 'permissions',
          label: t('accessControl.actions.permissions'),
          icon: KeyRound,
          hidden: user.role !== 'EMPLOYEE',
          onClick: () => onPermissions(user),
        },
        {
          key: 'status',
          label: t(user.active ? 'accessControl.actions.disable' : 'accessControl.actions.enable'),
          icon: ShieldCheck,
          tone: user.active ? 'danger' : 'default',
          onClick: () => onStatusChange(user),
        },
      ],
    }),
  ]

  return (
    <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col rounded-xl border">
      <div className="border-app-border flex flex-wrap items-center gap-3 border-b p-3">
        <div className="bg-surface-muted flex rounded-lg p-1">
          <button
            type="button"
            onClick={() => onUserGroupChange('students')}
            className={`${userGroup === 'students' ? 'bg-surface text-primary shadow-sm' : 'text-app-muted'} rounded-md px-4 py-2 font-semibold`}
          >
            Sinh viên
          </button>
          <button
            type="button"
            onClick={() => onUserGroupChange('staff')}
            className={`${userGroup === 'staff' ? 'bg-surface text-primary shadow-sm' : 'text-app-muted'} rounded-md px-4 py-2 font-semibold`}
          >
            Nhân viên
          </button>
        </div>
        <label className="border-app-border bg-surface flex max-w-md items-center rounded-lg border px-3">
          <Search className="text-app-muted" size={16} />
          <input
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="Tìm theo tên, tài khoản hoặc email..."
            className="text-app w-full bg-transparent px-2 py-2 outline-none"
          />
        </label>
      </div>
      <DataTable
        tableId="access-control.users"
        rows={users}
        columns={columns}
        getRowKey={(user) => user.id}
        emptyContent="Không tìm thấy người dùng phù hợp."
        minWidth={900}
        features={{
          sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange },
        }}
        pagination={{
          currentPage: page,
          pageSize,
          totalItems: total,
          onPageChange,
          onPageSizeChange,
        }}
      />
    </section>
  )
}
