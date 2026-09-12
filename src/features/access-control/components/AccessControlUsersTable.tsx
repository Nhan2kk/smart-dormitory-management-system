import { KeyRound, MoreHorizontal, Search, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dropdown, Pagination } from '../../../common/components'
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
      <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[900px] border-collapse">
          <thead className="bg-surface-muted text-app sticky top-0">
            <tr>
              {[
                'STT',
                'Người dùng',
                'Tài khoản',
                'Vai trò',
                'Quyền hiệu lực',
                'Trạng thái',
                'Thao tác',
              ].map((label) => (
                <th key={label} className="border-app-border border p-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => (
              <tr key={user.id} className="hover:bg-secondary/10">
                <td className="border-app-border border p-3 text-center">
                  {(page - 1) * pageSize + index + 1}
                </td>
                <td className="border-app-border border p-3">
                  <span className="text-app block font-medium">{user.fullName}</span>
                  <span className="text-app-muted">{user.email ?? '—'}</span>
                </td>
                <td className="border-app-border border p-3">{user.username}</td>
                <td className="border-app-border border p-3">
                  {user.role === 'STUDENT' ? (
                    <span className="text-app">Sinh viên</span>
                  ) : (
                    <Dropdown
                      value={user.role}
                      options={STAFF_ROLE_OPTIONS}
                      onChange={(value) => onRoleChange(user, value)}
                    />
                  )}
                </td>
                <td className="border-app-border border p-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <KeyRound size={14} />
                    {user.role === 'ADMIN' ? 'Toàn quyền' : `${user.permissionCodes.length} quyền`}
                  </span>
                </td>
                <td className="border-app-border border p-3 text-center">
                  <span className={`status-badge ${user.active ? 'soft-success' : 'soft-warning'}`}>
                    {user.active ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="border-app-border border p-3 text-center">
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
                        {t(
                          user.active
                            ? 'accessControl.actions.disable'
                            : 'accessControl.actions.enable',
                        )}
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="text-app-muted p-8 text-center">Không tìm thấy người dùng phù hợp.</p>
        )}
      </div>
      <div className="border-app-border border-t p-3">
        <Pagination
          currentPage={page}
          totalItems={total}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </div>
    </section>
  )
}
