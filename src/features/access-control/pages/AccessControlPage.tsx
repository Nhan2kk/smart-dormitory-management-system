import {
  ChevronDown,
  ChevronRight,
  Eye,
  KeyRound,
  MoreHorizontal,
  RotateCcw,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react'
import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, ConfirmDialog, Dropdown, Pagination } from '../../../common/components'
import type {
  AccessRole,
  AccessRoleKey,
  AccessStatus,
  AccessUser,
  SystemPermission,
} from '../../../common/types'
import {
  MOCK_ACCESS_ROLES,
  MOCK_ACCESS_USERS,
  MOCK_SYSTEM_PERMISSIONS,
} from '../../../mocks/access-control.mock'

const STATUS_CLASS: Record<AccessStatus, string> = {
  active: 'soft-success',
  disabled: 'soft-warning',
}
const ROLE_CLASS: Record<AccessRoleKey, string> = {
  staff: 'soft-accent',
  student: 'soft-primary',
  administrator: 'soft-danger',
  accountant: 'soft-warning',
  security: 'soft-success',
}
type AccessTarget = { kind: 'user'; item: AccessUser } | { kind: 'role'; item: AccessRole }
type ConfirmAction =
  | { type: 'disable'; target: AccessTarget }
  | { type: 'save'; target: AccessTarget; permissionIds: string[] }

export function AccessControlPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [users, setUsers] = useState(MOCK_ACCESS_USERS)
  const [roles, setRoles] = useState(MOCK_ACCESS_ROLES)
  const [tab, setTab] = useState<'users' | 'roles'>('users')
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [actionId, setActionId] = useState<string | null>(null)
  const [detailsTarget, setDetailsTarget] = useState<AccessTarget | null>(null)
  const [permissionTarget, setPermissionTarget] = useState<AccessTarget | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const filteredUsers = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return users.filter(
      (user) =>
        (!search ||
          user.fullName.toLocaleLowerCase(locale).includes(search) ||
          user.code.toLocaleLowerCase(locale).includes(search) ||
          user.email.toLocaleLowerCase(locale).includes(search)) &&
        (roleFilter === 'all' || user.roleId === roleFilter) &&
        (statusFilter === 'all' || user.status === statusFilter),
    )
  }, [keyword, locale, roleFilter, statusFilter, users])
  const filteredRoles = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return roles.filter(
      (role) =>
        (!search ||
          t(`accessControl.roles.${role.key}`).toLocaleLowerCase(locale).includes(search)) &&
        (statusFilter === 'all' || role.status === statusFilter),
    )
  }, [keyword, locale, roles, statusFilter, t])
  const activeRows = tab === 'users' ? filteredUsers : filteredRoles
  const safePage = Math.min(page, Math.max(1, Math.ceil(activeRows.length / pageSize)))
  const pageUsers = filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize)
  const pageRoles = filteredRoles.slice((safePage - 1) * pageSize, safePage * pageSize)

  const roleById = (id: string) => roles.find((role) => role.id === id) ?? roles[0]!
  const resetFilters = () => {
    setKeyword('')
    setRoleFilter('all')
    setStatusFilter('all')
    setPage(1)
  }
  const openDetails = (target: AccessTarget) => {
    setActionId(null)
    setDetailsTarget(target)
  }
  const openPermissions = (target: AccessTarget) => {
    setActionId(null)
    setDetailsTarget(null)
    setPermissionTarget(target)
  }
  const handleConfirmedAction = () => {
    if (!confirmAction) return
    const now = new Date().toISOString()
    if (confirmAction.type === 'disable') {
      if (confirmAction.target.kind === 'user') {
        setUsers((current) =>
          current.map((item) =>
            item.id === confirmAction.target.item.id
              ? { ...item, status: 'disabled', updatedAt: now }
              : item,
          ),
        )
      } else {
        setRoles((current) =>
          current.map((item) =>
            item.id === confirmAction.target.item.id
              ? { ...item, status: 'disabled', updatedAt: now }
              : item,
          ),
        )
      }
      notify(t('accessControl.messages.disabled'), 'success')
    } else {
      if (confirmAction.target.kind === 'user') {
        setUsers((current) =>
          current.map((item) =>
            item.id === confirmAction.target.item.id
              ? { ...item, permissionIds: confirmAction.permissionIds, updatedAt: now }
              : item,
          ),
        )
      } else {
        setRoles((current) =>
          current.map((item) =>
            item.id === confirmAction.target.item.id
              ? { ...item, permissionIds: confirmAction.permissionIds, updatedAt: now }
              : item,
          ),
        )
      }
      setPermissionTarget(null)
      notify(t('accessControl.messages.saved'), 'success')
    }
    setConfirmAction(null)
  }

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('accessControl.title')}</h1>
      </header>

      <div className="border-app-border flex shrink-0 gap-5 border-b">
        {(['users', 'roles'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setTab(item)
              setPage(1)
              setActionId(null)
            }}
            className={`${tab === item ? 'border-primary text-primary' : 'border-transparent text-app-muted'} border-b-2 px-1 py-2.5 font-semibold`}
          >
            {t(`accessControl.tabs.${item}`)}
          </button>
        ))}
      </div>

      <section className="border-app-border bg-surface flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <div
          className={`border-app-border grid shrink-0 gap-2 border-b p-3 ${tab === 'users' ? 'lg:grid-cols-[minmax(280px,1fr)_220px_220px_auto]' : 'lg:grid-cols-[minmax(280px,1fr)_220px_auto]'}`}
        >
          <label className="focus-group border-app-border bg-surface-muted flex min-w-0 items-center rounded-lg border px-3">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t(
                `accessControl.filters.${tab === 'users' ? 'searchUser' : 'searchRole'}`,
              )}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          {tab === 'users' && (
            <Dropdown
              value={roleFilter}
              onChange={(value) => {
                setRoleFilter(value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: t('accessControl.filters.allRoles') },
                ...roles.map((role) => ({
                  value: role.id,
                  label: t(`accessControl.roles.${role.key}`),
                })),
              ]}
            />
          )}
          <Dropdown
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value)
              setPage(1)
            }}
            options={[
              { value: 'all', label: t('accessControl.filters.allStatuses') },
              { value: 'active', label: t('accessControl.status.active') },
              { value: 'disabled', label: t('accessControl.status.disabled') },
            ]}
          />
          <Button variant="secondary" onClick={resetFilters}>
            <span className="flex items-center justify-center gap-2 whitespace-nowrap">
              <RotateCcw size={15} /> {t('accessControl.filters.reset')}
            </span>
          </Button>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          {tab === 'users' ? (
            <UsersTable
              users={pageUsers}
              roles={roles}
              startIndex={(safePage - 1) * pageSize}
              locale={locale}
              actionId={actionId}
              onToggleActions={setActionId}
              onDetails={(user) => openDetails({ kind: 'user', item: user })}
              onPermissions={(user) => openPermissions({ kind: 'user', item: user })}
              onDisable={(user) =>
                setConfirmAction({ type: 'disable', target: { kind: 'user', item: user } })
              }
            />
          ) : (
            <RolesTable
              roles={pageRoles}
              startIndex={(safePage - 1) * pageSize}
              locale={locale}
              actionId={actionId}
              onToggleActions={setActionId}
              onDetails={(role) => openDetails({ kind: 'role', item: role })}
              onPermissions={(role) => openPermissions({ kind: 'role', item: role })}
              onDisable={(role) =>
                setConfirmAction({ type: 'disable', target: { kind: 'role', item: role } })
              }
            />
          )}
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={activeRows.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
          />
        </div>
      </section>

      {detailsTarget && (
        <DetailsModal
          target={detailsTarget}
          role={
            detailsTarget.kind === 'user' ? roleById(detailsTarget.item.roleId) : detailsTarget.item
          }
          locale={locale}
          onClose={() => setDetailsTarget(null)}
          onPermissions={() => openPermissions(detailsTarget)}
        />
      )}
      {permissionTarget && (
        <PermissionModal
          target={permissionTarget}
          role={
            permissionTarget.kind === 'user'
              ? roleById(permissionTarget.item.roleId)
              : permissionTarget.item
          }
          onClose={() => setPermissionTarget(null)}
          onSave={(permissionIds) =>
            setConfirmAction({ type: 'save', target: permissionTarget, permissionIds })
          }
        />
      )}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={confirmAction?.type === 'disable' ? 'danger' : 'info'}
        title={t(
          `accessControl.confirm.${confirmAction?.type === 'disable' ? 'disableTitle' : 'saveTitle'}`,
        )}
        message={t(
          `accessControl.confirm.${confirmAction?.type === 'disable' ? 'disableMessage' : 'saveMessage'}`,
        )}
        confirmLabel={t(
          `accessControl.actions.${confirmAction?.type === 'disable' ? 'disable' : 'save'}`,
        )}
        cancelLabel={t('common.cancel')}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmedAction}
      />
    </div>
  )
}

function UsersTable({
  users,
  roles,
  startIndex,
  locale,
  actionId,
  onToggleActions,
  onDetails,
  onPermissions,
  onDisable,
}: {
  users: AccessUser[]
  roles: AccessRole[]
  startIndex: number
  locale: string
  actionId: string | null
  onToggleActions: (id: string | null) => void
  onDetails: (item: AccessUser) => void
  onPermissions: (item: AccessUser) => void
  onDisable: (item: AccessUser) => void
}) {
  const { t } = useTranslation()
  const roleById = (id: string) => roles.find((role) => role.id === id) ?? roles[0]!
  return (
    <table className="w-full min-w-[1150px] border-collapse whitespace-nowrap">
      <thead className="table-head text-app-muted sticky top-0 z-10">
        <tr>
          {[
            'index',
            'fullName',
            'userCode',
            'email',
            'role',
            'permissionCount',
            'status',
            'updatedAt',
            'actions',
          ].map((key) => (
            <th key={key} className="px-3 py-2.5 font-semibold">
              {t(`accessControl.table.${key}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.map((user, index) => {
          const role = roleById(user.roleId)
          return (
            <tr key={user.id} className="cursor-pointer" onClick={() => onDetails(user)}>
              <td data-column="index" className="text-app-muted px-3 py-3">
                {startIndex + index + 1}
              </td>
              <td className="text-app px-3 py-3 font-medium">{user.fullName}</td>
              <td className="text-app px-3 py-3">{user.code}</td>
              <td className="text-app px-3 py-3">{user.email}</td>
              <td className="px-3 py-3">
                <span className={`status-badge ${ROLE_CLASS[role.key]}`}>
                  {t(`accessControl.roles.${role.key}`)}
                </span>
              </td>
              <td className="text-app px-3 py-3 text-center">
                {user.permissionIds.length}/{role.permissionIds.length}
              </td>
              <td data-column="status" className="px-3 py-3">
                <StatusBadge status={user.status} />
              </td>
              <td className="text-app px-3 py-3">
                {new Date(user.updatedAt).toLocaleDateString(locale)}
              </td>
              <td className="relative px-3 py-3 text-center">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onToggleActions(actionId === user.id ? null : user.id)
                  }}
                  className="text-app-muted interactive-muted rounded-lg p-2"
                  aria-label={t('accessControl.table.actions')}
                >
                  <MoreHorizontal size={17} />
                </button>
                {actionId === user.id && (
                  <ActionMenu
                    disabled={user.status === 'disabled'}
                    onDetails={() => onDetails(user)}
                    onPermissions={() => onPermissions(user)}
                    onDisable={() => onDisable(user)}
                  />
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function RolesTable({
  roles,
  startIndex,
  locale,
  actionId,
  onToggleActions,
  onDetails,
  onPermissions,
  onDisable,
}: {
  roles: AccessRole[]
  startIndex: number
  locale: string
  actionId: string | null
  onToggleActions: (id: string | null) => void
  onDetails: (item: AccessRole) => void
  onPermissions: (item: AccessRole) => void
  onDisable: (item: AccessRole) => void
}) {
  const { t } = useTranslation()
  return (
    <table className="w-full min-w-[900px] border-collapse whitespace-nowrap">
      <thead className="table-head text-app-muted sticky top-0 z-10">
        <tr>
          {[
            'index',
            'roleName',
            'description',
            'permissionCount',
            'status',
            'updatedAt',
            'actions',
          ].map((key) => (
            <th key={key} className="px-3 py-2.5 font-semibold">
              {t(`accessControl.table.${key}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {roles.map((role, index) => (
          <tr key={role.id} className="cursor-pointer" onClick={() => onDetails(role)}>
            <td data-column="index" className="text-app-muted px-3 py-3">
              {startIndex + index + 1}
            </td>
            <td className="px-3 py-3">
              <span className={`status-badge ${ROLE_CLASS[role.key]}`}>
                {t(`accessControl.roles.${role.key}`)}
              </span>
            </td>
            <td className="text-app px-3 py-3">{t(role.descriptionKey)}</td>
            <td className="text-app px-3 py-3 text-center">{role.permissionIds.length}</td>
            <td data-column="status" className="px-3 py-3">
              <StatusBadge status={role.status} />
            </td>
            <td className="text-app px-3 py-3">
              {new Date(role.updatedAt).toLocaleDateString(locale)}
            </td>
            <td className="relative px-3 py-3 text-center">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onToggleActions(actionId === role.id ? null : role.id)
                }}
                className="text-app-muted interactive-muted rounded-lg p-2"
                aria-label={t('accessControl.table.actions')}
              >
                <MoreHorizontal size={17} />
              </button>
              {actionId === role.id && (
                <ActionMenu
                  disabled={role.status === 'disabled'}
                  onDetails={() => onDetails(role)}
                  onPermissions={() => onPermissions(role)}
                  onDisable={() => onDisable(role)}
                />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ActionMenu({
  disabled,
  onDetails,
  onPermissions,
  onDisable,
}: {
  disabled: boolean
  onDetails: () => void
  onPermissions: () => void
  onDisable: () => void
}) {
  const { t } = useTranslation()
  const action = (callback: () => void) => (event: MouseEvent) => {
    event.stopPropagation()
    callback()
  }
  return (
    <div className="border-app-border bg-surface absolute top-11 right-3 z-30 w-40 rounded-lg border p-1.5 text-left shadow-lg">
      <button
        type="button"
        onClick={action(onDetails)}
        className="text-app interactive-muted flex w-full items-center gap-2 rounded-md px-3 py-2"
      >
        <Eye size={15} />
        {t('accessControl.actions.details')}
      </button>
      <button
        type="button"
        onClick={action(onPermissions)}
        className="text-app interactive-muted flex w-full items-center gap-2 rounded-md px-3 py-2"
      >
        <KeyRound size={15} />
        {t('accessControl.actions.permissions')}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={action(onDisable)}
        className="text-danger interactive-muted flex w-full items-center gap-2 rounded-md px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ShieldCheck size={15} />
        {t('accessControl.actions.disable')}
      </button>
    </div>
  )
}

function DetailsModal({
  target,
  role,
  locale,
  onClose,
  onPermissions,
}: {
  target: AccessTarget
  role: AccessRole
  locale: string
  onClose: () => void
  onPermissions: () => void
}) {
  const { t } = useTranslation()
  const permissionIds = target.item.permissionIds
  const title =
    target.kind === 'user' ? 'accessControl.details.userTitle' : 'accessControl.details.roleTitle'
  return (
    <ModalShell title={t(title)} onClose={onClose}>
      <div className="app-scrollbar max-h-[70vh] overflow-y-auto p-5">
        <TargetHeader target={target} role={role} />
        <div className="soft-primary mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg p-3">
          <p>
            <strong>
              {t('accessControl.details.currentPermissions', {
                current: permissionIds.length,
                total: role.permissionIds.length,
              })}
            </strong>
          </p>
          <p className="text-app-muted">
            {t('accessControl.details.lastUpdated')}:{' '}
            {new Date(target.item.updatedAt).toLocaleString(locale)} · {target.item.updatedBy}
          </p>
        </div>
        <PermissionGroups
          permissions={MOCK_SYSTEM_PERMISSIONS.filter((permission) =>
            role.permissionIds.includes(permission.id),
          )}
          selectedIds={permissionIds}
          readOnly
        />
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button onClick={onPermissions}>
          <span className="flex items-center gap-2">
            <KeyRound size={15} />
            {t('accessControl.actions.permissions')}
          </span>
        </Button>
      </div>
    </ModalShell>
  )
}

function PermissionModal({
  target,
  role,
  onClose,
  onSave,
}: {
  target: AccessTarget
  role: AccessRole
  onClose: () => void
  onSave: (permissionIds: string[]) => void
}) {
  const { t } = useTranslation()
  const allowed =
    target.kind === 'user'
      ? MOCK_SYSTEM_PERMISSIONS.filter((item) => role.permissionIds.includes(item.id))
      : MOCK_SYSTEM_PERMISSIONS
  const [selectedIds, setSelectedIds] = useState(target.item.permissionIds)
  const [search, setSearch] = useState('')
  const visible = allowed.filter((item) =>
    t(item.nameKey).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  )
  return (
    <ModalShell
      title={t(
        target.kind === 'user'
          ? 'accessControl.permissionModal.userTitle'
          : 'accessControl.permissionModal.roleTitle',
      )}
      onClose={onClose}
      wide
    >
      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
        <TargetHeader target={target} role={role} />
        <div className="mt-4 grid grid-cols-3 gap-2">
          <SummaryCard
            icon={<UsersRound size={18} />}
            value={role.permissionIds.length}
            label={t('accessControl.permissionModal.fromRole')}
            tone="soft-primary"
          />
          <SummaryCard
            icon={<ShieldCheck size={18} />}
            value={selectedIds.length}
            label={t('accessControl.permissionModal.granted')}
            tone="soft-success"
          />
          <SummaryCard
            icon={<KeyRound size={18} />}
            value={Math.max(0, allowed.length - selectedIds.length)}
            label={t('accessControl.permissionModal.revoked')}
            tone="soft-danger"
          />
        </div>
        <div className="soft-primary mt-3 rounded-lg p-3">
          {t('accessControl.permissionModal.scopeNotice', {
            role: t(`accessControl.roles.${role.key}`),
          })}
        </div>
        <label className="focus-group border-app-border bg-surface-muted mt-3 flex items-center rounded-lg border px-3">
          <Search className="text-app-muted" size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('accessControl.filters.searchPermission')}
            className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
          />
        </label>
        <div className="mt-3">
          <PermissionGroups
            permissions={visible}
            selectedIds={selectedIds}
            onToggle={(id) =>
              setSelectedIds((current) =>
                current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
              )
            }
          />
        </div>
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button onClick={() => onSave(selectedIds)}>{t('accessControl.actions.save')}</Button>
      </div>
    </ModalShell>
  )
}

function PermissionGroups({
  permissions,
  selectedIds,
  readOnly = false,
  onToggle,
}: {
  permissions: SystemPermission[]
  selectedIds: string[]
  readOnly?: boolean
  onToggle?: (id: string) => void
}) {
  const { t } = useTranslation()
  const groups = Array.from(new Set(permissions.map((item) => item.group)))
  const [openGroups, setOpenGroups] = useState(groups)
  return (
    <div className="space-y-2">
      {groups.map((group) => {
        const items = permissions.filter((item) => item.group === group)
        const open = openGroups.includes(group)
        return (
          <section key={group} className="border-app-border overflow-hidden rounded-lg border">
            <button
              type="button"
              onClick={() =>
                setOpenGroups((current) =>
                  open ? current.filter((item) => item !== group) : [...current, group],
                )
              }
              className="bg-surface-muted text-app flex w-full items-center gap-2 px-3 py-2.5 text-left font-semibold"
            >
              {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <span className="flex-1">{t(`accessControl.groups.${group}`)}</span>
              <span className="text-app-muted font-normal">({items.length})</span>
            </button>
            {open && (
              <div className="app-scrollbar overflow-x-auto">
                <table className="w-full min-w-[620px] table-fixed border-collapse">
                  <colgroup>
                    <col className="w-14" />
                    <col className="w-56" />
                    <col />
                    <col className="w-32" />
                  </colgroup>
                  <thead className="table-head text-app-muted">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t('common.sequenceNumber')}</th>
                      <th className="px-3 py-2 font-semibold">
                        {t('accessControl.table.permission')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('accessControl.table.description')}
                      </th>
                      <th className="px-3 py-2 font-semibold">{t('accessControl.table.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((permission, index) => {
                      const selected = selectedIds.includes(permission.id)
                      return (
                        <tr key={permission.id}>
                          <td data-column="index" className="px-3 py-2.5">
                            {index + 1}
                          </td>
                          <td className="text-app px-3 py-2.5">
                            <div className="flex items-center gap-3">
                              {!readOnly && (
                                <PermissionSwitch
                                  checked={selected}
                                  label={t(permission.nameKey)}
                                  onChange={() => onToggle?.(permission.id)}
                                />
                              )}
                              <span>{t(permission.nameKey)}</span>
                            </div>
                          </td>
                          <td className="text-app-muted px-3 py-2.5">
                            {t(permission.descriptionKey)}
                          </td>
                          <td data-column="status" className="px-3 py-2.5">
                            <span
                              className={`${selected ? 'soft-success' : 'bg-surface-muted text-app-muted'} status-badge`}
                            >
                              {t(
                                selected
                                  ? 'accessControl.permissionStatus.granted'
                                  : 'accessControl.permissionStatus.notGranted',
                              )}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

function PermissionSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean
  label: string
  onChange: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`${checked ? 'bg-primary border-primary' : 'bg-surface-muted border-app-border'} focus-token relative h-5 w-9 shrink-0 rounded-full border transition-colors`}
    >
      <span
        aria-hidden="true"
        className={`${checked ? 'bg-on-primary translate-x-4' : 'bg-surface translate-x-0'} absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full shadow-sm transition-transform`}
      />
    </button>
  )
}

function TargetHeader({ target, role }: { target: AccessTarget; role: AccessRole }) {
  const { t } = useTranslation()
  const name =
    target.kind === 'user' ? target.item.fullName : t(`accessControl.roles.${target.item.key}`)
  const subtitle =
    target.kind === 'user'
      ? `${target.item.code} · ${target.item.email}`
      : t(target.item.descriptionKey)
  const initials = name
    .split(' ')
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="soft-primary grid h-12 w-12 shrink-0 place-items-center rounded-full text-sm font-semibold">
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-app text-sm font-semibold">{name}</h3>
        <p className="text-app-muted mt-1 truncate">{subtitle}</p>
      </div>
      <div className="text-right">
        <span className={`status-badge ${ROLE_CLASS[role.key]}`}>
          {t(`accessControl.roles.${role.key}`)}
        </span>
        <div className="mt-1">
          <StatusBadge status={target.item.status} />
        </div>
      </div>
    </div>
  )
}

function SummaryCard({
  icon,
  value,
  label,
  tone,
}: {
  icon: ReactNode
  value: number
  label: string
  tone: string
}) {
  return (
    <div className="border-app-border flex items-center gap-2 rounded-lg border p-3">
      <span className={`${tone} grid h-9 w-9 shrink-0 place-items-center rounded-full`}>
        {icon}
      </span>
      <div>
        <p className="text-app text-sm font-semibold">{value}</p>
        <p className="text-app-muted">{label}</p>
      </div>
    </div>
  )
}
function StatusBadge({ status }: { status: AccessStatus }) {
  const { t } = useTranslation()
  return (
    <span className={`${STATUS_CLASS[status]} status-badge gap-1.5`}>
      <span
        className={`${status === 'active' ? 'bg-success' : 'bg-warning'} h-2 w-2 rounded-full`}
      />
      {t(`accessControl.status.${status}`)}
    </span>
  )
}
function ModalShell({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <section
        className={`border-app-border bg-surface flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border shadow-2xl ${wide ? 'max-w-4xl' : 'max-w-3xl'}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-app-muted interactive-muted rounded-lg p-2"
            aria-label={title}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
