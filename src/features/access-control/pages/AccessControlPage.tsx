import { permissionLabel, permissionGroupLabel } from '../utils/permission-label'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { History, ShieldCheck, UsersRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PageSkeleton,
  Skeleton,
  SkeletonTablePanel,
  RefreshButton,
} from '../../../common/components'
import type { DataTableSort, UserRole } from '../../../common/types'
import {
  accessControlApi,
  type PermissionDto,
  type RoleAccessDto,
  type UserAccessDto,
} from '../api/access-control.api'
import type { AuditLogDto } from '../../audit-logs/api/audit-log.api'
import {
  AccessControlTabButton,
  AccessControlUsersTable,
  ApplyScopeDialog,
  AuditLogTable,
  EmployeePermissionModal,
} from '../components'

const USER_COLLATOR = new Intl.Collator('vi-VN', { numeric: true, sensitivity: 'base' })

/** Giá trị dùng để sắp từng cột của bảng người dùng (khóa trùng khóa cột). */
const USER_SORT_VALUES: Record<string, (user: UserAccessDto) => string | number> = {
  fullName: (user) => user.fullName,
  username: (user) => user.username,
  role: (user) => user.role,
  permissions: (user) =>
    user.role === 'ADMIN' ? Number.MAX_SAFE_INTEGER : user.permissionCodes.length,
  active: (user) => (user.active ? 1 : 0),
}

export function AccessControlPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<'roles' | 'users' | 'audit'>('roles')
  const [permissions, setPermissions] = useState<PermissionDto[]>([])
  const [roles, setRoles] = useState<RoleAccessDto[]>([])
  const [users, setUsers] = useState<UserAccessDto[]>([])
  const [userGroup, setUserGroup] = useState<'students' | 'staff'>('students')
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([])
  const [selectedRole, setSelectedRole] = useState<UserRole>('EMPLOYEE')
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [applyScopeOpen, setApplyScopeOpen] = useState(false)
  const [employeePermissionTarget, setEmployeePermissionTarget] = useState<UserAccessDto | null>(
    null,
  )
  const [employeeSelectedCodes, setEmployeeSelectedCodes] = useState<string[]>([])
  const [employeePermissionSaving, setEmployeePermissionSaving] = useState(false)
  // Tăng lên để tải lại toàn bộ dữ liệu phân quyền (nút tải lại).
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    Promise.all([
      accessControlApi.getPermissions(),
      accessControlApi.getRoles(),
      accessControlApi.getStudentUsers(),
      accessControlApi.getEmployeeUsers(),
      accessControlApi.getAuditLogs(),
    ])
      .then(([permissionData, roleData, studentData, staffData, auditData]) => {
        setPermissions(permissionData)
        setRoles(roleData)
        setUsers([...studentData, ...staffData])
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
  }, [notify, reloadKey])

  const role = roles.find((item) => item.role === selectedRole)
  const effectiveCodes =
    selectedRole === 'ADMIN' ? permissions.map((item) => item.code) : selectedCodes
  const groupedPermissions = useMemo(
    () =>
      permissions
        .filter(
          (permission) =>
            permission.code !== 'ai.cau_hinh' &&
            role?.availablePermissionCodes.includes(permission.code),
        )
        .reduce<Record<string, PermissionDto[]>>((groups, permission) => {
          ;(groups[permission.group] ??= []).push(permission)
          return groups
        }, {}),
    [permissions, role],
  )
  const filteredUsers = useMemo(() => {
    const value = keyword.trim().toLocaleLowerCase('vi-VN')
    return users.filter(
      (user) =>
        (userGroup === 'students' ? user.role === 'STUDENT' : user.role !== 'STUDENT') &&
        (!value ||
          user.fullName.toLocaleLowerCase('vi-VN').includes(value) ||
          user.username.toLocaleLowerCase('vi-VN').includes(value) ||
          user.email?.toLocaleLowerCase('vi-VN').includes(value)),
    )
  }, [keyword, userGroup, users])
  useReportExportSource('access-control.users', async () => ({
    content: filteredUsers,
    totalPages: 1,
  }))

  // Danh sách đã tải đủ ở client: sắp toàn bộ rồi mới cắt trang, để thứ tự đúng trên mọi trang.
  const sortedUsers = useMemo(() => {
    if (!sort) return filteredUsers
    const value = USER_SORT_VALUES[sort.key]
    if (!value) return filteredUsers
    const direction = sort.order === 'desc' ? -1 : 1
    return [...filteredUsers].sort((left, right) => {
      const a = value(left)
      const b = value(right)
      const order =
        typeof a === 'number' && typeof b === 'number'
          ? a - b
          : USER_COLLATOR.compare(String(a), String(b))
      return order * direction
    })
  }, [filteredUsers, sort])
  const pageUsers = sortedUsers.slice((page - 1) * pageSize, page * pageSize)

  const refreshAuditLogs = () => {
    void accessControlApi
      .getAuditLogs()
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

  const grantedCodes = selectedCodes.filter((code) => !role?.permissionCodes.includes(code))

  const savePermissions = async () => {
    if (!role?.editable) return
    // Employee role + newly enabled permissions: admin picks "all employees" or "role only".
    if (selectedRole === 'EMPLOYEE' && grantedCodes.length > 0) {
      setApplyScopeOpen(true)
      return
    }
    await persistRolePermissions(true)
  }

  const persistRolePermissions = async (applyToUsers: boolean) => {
    if (!role?.editable) return
    setSaving(true)
    try {
      const updated = await accessControlApi.updateRolePermissions(
        selectedRole,
        selectedCodes,
        applyToUsers,
      )
      setRoles((current) => current.map((item) => (item.role === updated.role ? updated : item)))
      setSelectedCodes(updated.permissionCodes)
      setApplyScopeOpen(false)
      if (selectedRole === 'EMPLOYEE') {
        const staff = await accessControlApi.getEmployeeUsers()
        setUsers((current) => [...current.filter((item) => item.role === 'STUDENT'), ...staff])
      }
      refreshAuditLogs()
      notify(`Đã cập nhật quyền của vai trò ${updated.name}`, 'success')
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

  const openEmployeePermissions = (user: UserAccessDto) => {
    if (user.role !== 'EMPLOYEE') return
    setEmployeePermissionTarget(user)
    setEmployeeSelectedCodes(user.permissionCodes)
  }

  const saveEmployeePermissions = async () => {
    if (!employeePermissionTarget) return
    setEmployeePermissionSaving(true)
    try {
      const updated = await accessControlApi.updateEmployeePermissions(
        employeePermissionTarget.id,
        employeeSelectedCodes,
      )
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setEmployeePermissionTarget(null)
      refreshAuditLogs()
      notify('Đã cập nhật quyền riêng của nhân viên', 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể cập nhật quyền nhân viên', 'error')
    } finally {
      setEmployeePermissionSaving(false)
    }
  }

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">Phân quyền hệ thống</h1>
        <div className="flex items-center gap-2">
          {tab !== 'roles' && (
            <ExportButton
              tableId={tab === 'users' ? 'access-control.users' : 'access-control.audit-log'}
            />
          )}
          <RefreshButton
            onClick={() => {
              setLoading(true)
              setReloadKey((value) => value + 1)
            }}
            loading={loading}
          />
        </div>
      </header>
      <div role="tablist" className="border-app-border flex shrink-0 border-b">
        <AccessControlTabButton
          active={tab === 'roles'}
          onClick={() => setTab('roles')}
          icon={<ShieldCheck size={17} />}
        >
          Theo vai trò
        </AccessControlTabButton>
        <AccessControlTabButton
          active={tab === 'users'}
          onClick={() => setTab('users')}
          icon={<UsersRound size={17} />}
        >
          Người dùng
        </AccessControlTabButton>
        <AccessControlTabButton
          active={tab === 'audit'}
          onClick={() => setTab('audit')}
          icon={<History size={17} />}
        >
          Nhật ký thao tác
        </AccessControlTabButton>
      </div>

      {loading ? (
        // Khung chờ theo bố cục của tab đang mở (vai trò: danh sách + lưới quyền; còn lại: bảng).
        <PageSkeleton
          className={
            tab === 'roles'
              ? 'grid min-h-0 flex-1 gap-3 lg:grid-cols-[260px_1fr]'
              : 'flex min-h-0 flex-1'
          }
        >
          {tab === 'roles' ? (
            <>
              <div className="border-app-border bg-surface space-y-2 rounded-xl border p-3">
                <Skeleton className="mb-3 h-4 w-36" />
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
              <div className="border-app-border bg-surface min-h-0 rounded-xl border">
                <div className="border-app-border flex items-center justify-between gap-3 border-b p-4">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3.5 w-2/3" />
                  </div>
                  <Skeleton className="h-10 w-28 rounded-lg" />
                </div>
                <div className="space-y-4 p-4">
                  {Array.from({ length: 2 }, (_, group) => (
                    <div key={group} className="border-app-border rounded-lg border p-3">
                      <Skeleton className="mb-3 h-4 w-32" />
                      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 6 }, (_, i) => (
                          <Skeleton key={i} className="h-16 w-full rounded-lg" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <SkeletonTablePanel toolbar columns={7} className="flex-1" />
          )}
        </PageSkeleton>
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
                      ? 'Chọn chức năng sinh viên được sử dụng. API sinh viên vẫn chỉ trả dữ liệu chính chủ.'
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
              <div className="space-y-4">
                {Object.entries(groupedPermissions).map(([group, items]) => (
                  <div key={group} className="border-app-border rounded-lg border p-3">
                    <h3 className="text-app mb-2 text-sm font-semibold">
                      {permissionGroupLabel(group, t)}
                    </h3>
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                      {items.map((permission) => (
                        <label
                          key={permission.code}
                          className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border p-3 text-left"
                        >
                          <input
                            type="checkbox"
                            checked={effectiveCodes.includes(permission.code)}
                            disabled={!role?.editable}
                            onChange={() => togglePermission(permission.code)}
                            className="shrink-0"
                          />
                          <span>
                            <span className="text-app block font-medium">
                              {permissionLabel(permission, t)}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      ) : tab === 'users' ? (
        <AccessControlUsersTable
          users={pageUsers}
          userGroup={userGroup}
          keyword={keyword}
          page={page}
          pageSize={pageSize}
          total={filteredUsers.length}
          sort={sort}
          onSortChange={(next) => {
            setSort(next)
            setPage(1)
          }}
          onKeywordChange={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          onUserGroupChange={(group) => {
            setUserGroup(group)
            setKeyword('')
            setPage(1)
          }}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onRoleChange={(user, value) => void changeUserRole(user, value)}
          onPermissions={openEmployeePermissions}
          onStatusChange={(user) => void toggleUserStatus(user)}
        />
      ) : (
        <AuditLogTable auditLogs={auditLogs} users={users} />
      )}
      <ApplyScopeDialog
        open={applyScopeOpen}
        grantedCount={grantedCodes.length}
        saving={saving}
        onConfirm={(applyToUsers) => void persistRolePermissions(applyToUsers)}
        onCancel={() => setApplyScopeOpen(false)}
      />
      {employeePermissionTarget && (
        <EmployeePermissionModal
          employee={employeePermissionTarget}
          permissions={permissions.filter((permission) =>
            roles
              .find((item) => item.role === 'EMPLOYEE')
              ?.permissionCodes.includes(permission.code),
          )}
          selectedCodes={employeeSelectedCodes}
          saving={employeePermissionSaving}
          onToggle={(code) =>
            setEmployeeSelectedCodes((current) =>
              current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
            )
          }
          onClose={() => setEmployeePermissionTarget(null)}
          onSave={() => void saveEmployeePermissions()}
        />
      )}
    </div>
  )
}
