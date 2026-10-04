import { KeyRound, MoreHorizontal, Search, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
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
      header: 'Tài khoản',
      minWidth: 150,
      render: (user) => user.username,
    },
    {
      key: 'role',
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
    {
      key: 'actions',
      dataColumn: 'actions',
      header: 'Thao tác',
      width: 120,
      align: 'center',
      render: (user) => (
        <div className="group/action relative inline-flex">
          <button
            type="button"
            className="text-app-muted interactive-muted rounded-lg p-2"
            aria-label={t('accessControl.table.actions')}
          >
            <MoreHorizontal size={17} />
          </button>
          <div className="border-app-border bg-surface invisible absolute top-full right-0 z-30 w-44 rounded-lg border p-1.5 text-left opacity-0 shadow-lg transition group-hover/action:visible group-hover/action:opacity-100 group-focus-within/action:visible group-focus-within/action:opacity-100">
            {user.role === 'EMPLOYEE' && (
              <button
                type="button"
                onClick={() => onPermissions(user)}
                className="text-app interactive-muted flex w-full items-center gap-2 rounded-md px-3 py-2"
              >
                <KeyRound size={15} /> {t('accessControl.actions.permissions')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onStatusChange(user)}
              className="text-danger interactive-muted flex w-full items-center gap-2 rounded-md px-3 py-2"
            >
              <ShieldCheck size={15} />{' '}
              {t(user.active ? 'accessControl.actions.disable' : 'accessControl.actions.enable')}
            </button>
          </div>
        </div>
      ),
    },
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
        <label className="border-app-border bg-surface-muted flex max-w-md items-center rounded-lg border px-3">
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
