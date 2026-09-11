import { History, KeyRound, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, Pagination } from '../../../common/components'
import type { UserRole } from '../../../common/types'
import {
  accessControlApi,
  type PermissionDto,
  type RoleAccessDto,
  type UserAccessDto,
} from '../api/access-control.api'
import { auditLogApi, type AuditLogDto } from '../../audit-logs/api/audit-log.api'

const STAFF_ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Quản trị viên' },
  { value: 'EMPLOYEE', label: 'Nhân viên' },
]

const STUDENT_ROLE_OPTIONS = [{ value: 'STUDENT', label: 'Sinh viên' }]

export function AccessControlPage() {
  const { notify } = useAppStore()
  const [tab, setTab] = useState<'roles' | 'users' | 'audit'>('roles')
  const [permissions, setPermissions] = useState<PermissionDto[]>([])
  const [roles, setRoles] = useState<RoleAccessDto[]>([])
  const [users, setUsers] = useState<UserAccessDto[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([])
  const [selectedRole, setSelectedRole] = useState<UserRole>('EMPLOYEE')
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      accessControlApi.getPermissions(),
      accessControlApi.getRoles(),
      accessControlApi.getUsers(),
      auditLogApi.getLatest(),
    ])
      .then(([permissionData, roleData, userData, auditData]) => {
        setPermissions(permissionData)
        setRoles(roleData)
        setUsers(userData)
        setAuditLogs(auditData)
        setSelectedCodes(roleData.find((role) => role.role === 'EMPLOYEE')?.permissionCodes ?? [])
      })
      .catch((error: unknown) =>
        notify(
          error instanceof Error ? error.message : 'Không thể tải dữ liệu phân quyền',
          'error',
        ),
      )
      .finally(() => setLoading(false))
  }, [notify])

  const role = roles.find((item) => item.role === selectedRole)
  const effectiveCodes =
    selectedRole === 'ADMIN' ? permissions.map((item) => item.code) : selectedCodes
  const groupedPermissions = useMemo(
    () =>
      permissions.reduce<Record<string, PermissionDto[]>>((groups, permission) => {
        ;(groups[permission.group] ??= []).push(permission)
        return groups
      }, {}),
    [permissions],
  )
  const filteredUsers = useMemo(() => {
    const value = keyword.trim().toLocaleLowerCase('vi-VN')
    return users.filter(
      (user) =>
        !value ||
        user.fullName.toLocaleLowerCase('vi-VN').includes(value) ||
        user.username.toLocaleLowerCase('vi-VN').includes(value) ||
        user.email?.toLocaleLowerCase('vi-VN').includes(value),
    )
  }, [keyword, users])
  const pageUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize)

  const refreshAuditLogs = () => {
    void auditLogApi
      .getLatest()
      .then(setAuditLogs)
      .catch(() => undefined)
  }

  const selectRole = (nextRole: UserRole) => {
    setSelectedRole(nextRole)
    setSelectedCodes(roles.find((item) => item.role === nextRole)?.permissionCodes ?? [])
  }

  const togglePermission = (code: string) => {
    if (!role?.editable) return
    setSelectedCodes((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    )
  }

  const savePermissions = async () => {
    if (!role?.editable) return
    setSaving(true)
    try {
      const updated = await accessControlApi.updateRolePermissions(selectedRole, selectedCodes)
      setRoles((current) => current.map((item) => (item.role === updated.role ? updated : item)))
      setSelectedCodes(updated.permissionCodes)
      refreshAuditLogs()
      notify('Đã cập nhật quyền của vai trò nhân viên', 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể cập nhật quyền', 'error')
    } finally {
      setSaving(false)
    }
  }

  const changeUserRole = async (user: UserAccessDto, nextRole: string) => {
    try {
      const updated = await accessControlApi.updateUserRole(user.id, nextRole as UserRole)
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      refreshAuditLogs()
      notify('Đã thay đổi vai trò người dùng', 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể thay đổi vai trò', 'error')
    }
  }

  const toggleUserStatus = async (user: UserAccessDto) => {
    try {
      const updated = await accessControlApi.updateUserStatus(user.id, !user.active)
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      refreshAuditLogs()
      notify('Đã cập nhật trạng thái tài khoản', 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể cập nhật tài khoản', 'error')
    }
  }

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <h1 className="text-app text-[22px] font-semibold">Phân quyền hệ thống</h1>
      <div className="border-app-border flex gap-4 border-b">
        <TabButton
          active={tab === 'roles'}
          onClick={() => setTab('roles')}
          icon={<ShieldCheck size={17} />}
        >
          Theo vai trò
        </TabButton>
        <TabButton
          active={tab === 'users'}
          onClick={() => setTab('users')}
          icon={<UsersRound size={17} />}
        >
          Người dùng
        </TabButton>
        <TabButton
          active={tab === 'audit'}
          onClick={() => setTab('audit')}
          icon={<History size={17} />}
        >
          Nhật ký thao tác
        </TabButton>
      </div>

      {loading ? (
        <div className="border-app-border bg-surface grid min-h-64 place-items-center rounded-xl border">
          Đang tải dữ liệu phân quyền...
        </div>
      ) : tab === 'roles' ? (
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[260px_1fr]">
          <section className="border-app-border bg-surface rounded-xl border p-3">
            <h2 className="text-app mb-3 text-sm font-semibold">Ba vai trò hệ thống</h2>
            <div className="space-y-2">
              {roles.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => selectRole(item.role)}
                  className={`${selectedRole === item.role ? 'bg-secondary/20 text-primary' : 'interactive-muted text-app'} border-app-border flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left`}
                >
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-app-muted">
                    {item.role === 'ADMIN' ? 'Toàn quyền' : `${item.permissionCodes.length} quyền`}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="border-app-border bg-surface min-h-0 rounded-xl border">
            <div className="border-app-border flex items-center justify-between border-b p-4">
              <div>
                <h2 className="text-app text-sm font-semibold">Quyền của {role?.name}</h2>
                <p className="text-app-muted mt-1">
                  {selectedRole === 'ADMIN'
                    ? 'Quản trị viên luôn có toàn quyền và không thể bị thu hồi.'
                    : selectedRole === 'STUDENT'
                      ? 'Sinh viên dùng API riêng và chỉ truy cập dữ liệu chính chủ.'
                      : 'Chọn các chức năng mà nhân viên được phép sử dụng.'}
                </p>
              </div>
              {role?.editable && (
                <Button onClick={() => void savePermissions()} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu quyền'}
                </Button>
              )}
            </div>
            <div className="app-scrollbar max-h-[calc(100vh-260px)] overflow-y-auto p-4">
              {selectedRole === 'STUDENT' ? (
                <div className="bg-surface-muted text-app rounded-lg p-4">
                  Quyền sinh viên được bảo vệ theo role tại nhóm API <code>/student</code> và được
                  kiểm tra quyền sở hữu dữ liệu tại Backend.
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedPermissions).map(([group, items]) => (
                    <div key={group} className="border-app-border rounded-lg border p-3">
                      <h3 className="text-app mb-2 text-sm font-semibold">{group}</h3>
                      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                        {items.map((permission) => (
                          <label
                            key={permission.code}
                            className="border-app-border bg-surface-muted flex items-start gap-2 rounded-lg border p-3"
                          >
                            <input
                              type="checkbox"
                              checked={effectiveCodes.includes(permission.code)}
                              disabled={!role?.editable}
                              onChange={() => togglePermission(permission.code)}
                              className="mt-0.5"
                            />
                            <span>
                              <span className="text-app block font-medium">{permission.name}</span>
                              <code className="text-app-muted mt-1 block text-xs">
                                {permission.code}
                              </code>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : tab === 'users' ? (
        <UsersTable
          users={pageUsers}
          keyword={keyword}
          page={page}
          pageSize={pageSize}
          total={filteredUsers.length}
          onKeywordChange={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onRoleChange={(user, value) => void changeUserRole(user, value)}
          onStatusChange={(user) => void toggleUserStatus(user)}
        />
      ) : (
        <AuditLogTable auditLogs={auditLogs} users={users} />
      )}
    </div>
  )
}

function AuditLogTable({ auditLogs, users }: { auditLogs: AuditLogDto[]; users: UserAccessDto[] }) {
  const userNames = new Map(users.map((user) => [user.id, user.fullName]))
  const actionNames: Record<string, string> = {
    CAP_NHAT_QUYEN_VAI_TRO: 'Cập nhật quyền vai trò',
    DOI_VAI_TRO: 'Đổi vai trò người dùng',
    DOI_TRANG_THAI: 'Đổi trạng thái tài khoản',
  }
  const displayValue = (value: unknown) => {
    if (value === null || value === undefined || value === '') return '—'
    return typeof value === 'string' ? value : JSON.stringify(value)
  }

  return (
    <section className="border-app-border bg-surface min-h-0 flex-1 overflow-auto rounded-xl border">
      <table className="w-full min-w-[980px] border-collapse">
        <thead className="bg-surface-muted text-app sticky top-0">
          <tr>
            {[
              'Thời gian',
              'Người thao tác',
              'Hành động',
              'Đối tượng',
              'Trước thay đổi',
              'Sau thay đổi',
            ].map((label) => (
              <th key={label} className="border-app-border border p-3 text-left">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {auditLogs.map((audit) => (
            <tr key={audit.id} className="hover:bg-secondary/10 align-top">
              <td className="border-app-border whitespace-nowrap border p-3">
                {new Intl.DateTimeFormat('vi-VN', {
                  dateStyle: 'short',
                  timeStyle: 'medium',
                }).format(new Date(audit.occurredAt))}
              </td>
              <td className="border-app-border border p-3">
                {audit.actorName || userNames.get(audit.actorId) || audit.actorUsername}
              </td>
              <td className="border-app-border border p-3">
                {actionNames[audit.action] ?? audit.action}
              </td>
              <td className="border-app-border border p-3">
                <span className="block font-medium">{audit.targetType}</span>
                <code className="text-app-muted text-xs">{audit.targetId}</code>
              </td>
              <td className="border-app-border max-w-64 break-words border p-3">
                {displayValue(audit.beforeData)}
              </td>
              <td className="border-app-border max-w-64 break-words border p-3">
                {displayValue(audit.afterData)}
              </td>
            </tr>
          ))}
          {auditLogs.length === 0 && (
            <tr>
              <td colSpan={6} className="text-app-muted p-8 text-center">
                Chưa có thay đổi phân quyền nào được ghi nhận.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${active ? 'border-primary text-primary' : 'border-transparent text-app-muted'} flex items-center gap-2 border-b-2 px-2 py-3 font-semibold`}
    >
      {icon}
      {children}
    </button>
  )
}

function UsersTable({
  users,
  keyword,
  page,
  pageSize,
  total,
  onKeywordChange,
  onPageChange,
  onPageSizeChange,
  onRoleChange,
  onStatusChange,
}: {
  users: UserAccessDto[]
  keyword: string
  page: number
  pageSize: number
  total: number
  onKeywordChange: (value: string) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onRoleChange: (user: UserAccessDto, role: string) => void
  onStatusChange: (user: UserAccessDto) => void
}) {
  return (
    <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col rounded-xl border">
      <div className="border-app-border border-b p-3">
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
                  <Dropdown
                    value={user.role}
                    options={user.role === 'STUDENT' ? STUDENT_ROLE_OPTIONS : STAFF_ROLE_OPTIONS}
                    onChange={(value) => onRoleChange(user, value)}
                  />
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
                  <Button variant="secondary" onClick={() => onStatusChange(user)}>
                    {user.active ? 'Khóa' : 'Mở khóa'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
