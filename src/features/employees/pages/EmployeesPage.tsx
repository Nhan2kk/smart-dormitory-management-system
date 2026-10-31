import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserRoundCog } from 'lucide-react'
import {
  ConfirmDialog,
  createActionsColumn,
  DataTable,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
import {
  ManagementDialog,
  managementButton,
  managementInput,
  managementSecondary,
} from '../../../common/components/ManagementDialog'
import { FacilityImportDialog } from '../../../common/components/FacilityImportDialog'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { DataTableColumn } from '../../../common/types'
import { useBuildings } from '../../buildings/hooks/useBuildings'
import { EmployeePermissionModal } from '../../access-control/components/EmployeePermissionModal'
import {
  accessControlApi,
  type PermissionDto,
  type UserAccessDto,
} from '../../access-control/api/access-control.api'
import {
  employeeApi,
  type Employee,
  type EmployeeCreated,
  type EmployeeRequest,
  type EmployeeSearch,
} from '../api/employee.api'
import { useEmployees } from '../hooks/useEmployees'

type PermissionState = { employee: UserAccessDto; permissions: PermissionDto[]; selected: string[] }

export function EmployeesPage() {
  const { t } = useTranslation(),
    { notify } = useAppStore()
  const [query, setQuery] = useState<EmployeeSearch>({
    page: 0,
    size: 20,
    keyword: '',
    status: '',
    role: '',
    buildingId: '',
  })
  const { employees, total, statistics, loading, reload } = useEmployees(query),
    { buildings } = useBuildings({ size: 100 })
  const [form, setForm] = useState<Employee | 'new' | null>(null),
    [detail, setDetail] = useState<Employee | null>(null)
  const [status, setStatus] = useState<Employee | null>(null),
    [importing, setImporting] = useState(false)
  const [credentials, setCredentials] = useState<EmployeeCreated | null>(null),
    [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<{ employee: Employee; action: 'delete' | 'reset' } | null>(
    null,
  )
  const [permission, setPermission] = useState<PermissionState | null>(null)
  const report = (error: unknown) => notify(t(getErrorMessage(error)), 'error')
  const openPermissions = async (employee: Employee) => {
    try {
      const [catalog, roles, details] = await Promise.all([
        accessControlApi.getPermissions(),
        accessControlApi.getRoles(),
        employeeApi.detail(employee.id),
      ])
      setPermission({
        employee: { ...employee, permissionCodes: details.permissions },
        selected: details.permissions,
        permissions: catalog.filter((item) =>
          roles.find((role) => role.role === 'EMPLOYEE')?.permissionCodes.includes(item.code),
        ),
      })
    } catch (error) {
      report(error)
    }
  }
  const columns: DataTableColumn<Employee>[] = [
    { key: 'code', header: t('employees.code'), render: (row) => row.employeeCode },
    {
      key: 'name',
      header: t('employees.fullName'),
      render: (row) => (
        <div>
          <strong>{row.fullName}</strong>
          <p className="text-xs text-app-muted">{row.username}</p>
        </div>
      ),
    },
    { key: 'position', header: t('employees.position'), render: (row) => row.position },
    {
      key: 'department',
      header: t('employees.department'),
      render: (row) => row.department || '—',
    },
    { key: 'role', header: t('employees.role'), render: (row) => t(`employees.${row.role}`) },
    { key: 'status', header: t('employees.status'), render: (row) => t(`employees.${row.status}`) },
    {
      key: 'buildings',
      header: t('employees.buildings'),
      render: (row) => row.buildings.map((item) => item.name).join(', ') || '—',
    },
    createActionsColumn<Employee>({
      header: t('dataTable.actions'),
      getActions: (employee) => [
        { key: 'detail', label: t('common.view'), icon: Eye, onClick: () => setDetail(employee) },
        { key: 'edit', label: t('common.edit'), icon: Pencil, onClick: () => setForm(employee) },
        {
          key: 'status',
          label: t('employees.changeStatus'),
          icon: UserRoundCog,
          onClick: () => setStatus(employee),
        },
        {
          key: 'password',
          label: t('employees.resetPassword'),
          icon: KeyRound,
          onClick: () => setConfirm({ employee, action: 'reset' }),
        },
        ...(employee.role === 'EMPLOYEE'
          ? [
              {
                key: 'permissions',
                label: t('employees.permissions'),
                icon: ShieldCheck,
                onClick: () => void openPermissions(employee),
              },
            ]
          : []),
        {
          key: 'delete',
          label: t('common.delete'),
          icon: Trash2,
          onClick: () => setConfirm({ employee, action: 'delete' }),
        },
      ],
    }),
  ]
  return (
    <div className="space-y-5 p-5 text-app">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('employees.title')}</h1>
          <p className="text-sm text-app-muted">{t('employees.description')}</p>
        </div>
        <div className="flex gap-2">
          <button className={managementSecondary} onClick={() => setImporting(true)}>
            {t('imports.open')}
          </button>
          <button
            className={`${managementButton} flex items-center gap-2`}
            onClick={() => setForm('new')}
          >
            <Plus size={16} />
            {t('employees.add')}
          </button>
        </div>
      </header>
      <StatCardGrid count={4}>
        {(['total', 'active', 'onLeave', 'inactive'] as const).map((key) => (
          <StatCard
            key={key}
            icon={UserRoundCog}
            label={t(`employees.${key}`)}
            value={statistics?.[key] ?? '—'}
          />
        ))}
      </StatCardGrid>
      <div className="grid gap-3 sm:grid-cols-4">
        <input
          className={managementInput}
          value={query.keyword}
          placeholder={t('employees.search')}
          onChange={(event) => setQuery({ ...query, page: 0, keyword: event.target.value })}
        />
        <select
          className={managementInput}
          aria-label={t('employees.status')}
          value={query.status}
          onChange={(event) => setQuery({ ...query, page: 0, status: event.target.value })}
        >
          <option value="">{t('employees.allStatuses')}</option>
          {['active', 'on_leave', 'inactive'].map((item) => (
            <option key={item} value={item}>
              {t(`employees.${item}`)}
            </option>
          ))}
        </select>
        <select
          className={managementInput}
          aria-label={t('employees.role')}
          value={query.role}
          onChange={(event) => setQuery({ ...query, page: 0, role: event.target.value })}
        >
          <option value="">{t('employees.allRoles')}</option>
          {['ADMIN', 'EMPLOYEE'].map((item) => (
            <option key={item} value={item}>
              {t(`employees.${item}`)}
            </option>
          ))}
        </select>
        <select
          className={managementInput}
          aria-label={t('employees.buildings')}
          value={query.buildingId}
          onChange={(event) => setQuery({ ...query, page: 0, buildingId: event.target.value })}
        >
          <option value="">{t('employees.allBuildings')}</option>
          {buildings.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div className="rounded-xl border border-app-border bg-surface">
        <DataTable
          rows={employees}
          columns={columns}
          getRowKey={(row) => row.id}
          isLoading={loading}
          tableId="employees"
          pagination={{
            currentPage: query.page + 1,
            pageSize: query.size,
            totalItems: total,
            onPageChange: (page) => setQuery({ ...query, page: page - 1 }),
            onPageSizeChange: (size) => setQuery({ ...query, size, page: 0 }),
          }}
        />
      </div>
      {form && (
        <EmployeeForm
          key={form === 'new' ? 'new' : form.id}
          initial={form === 'new' ? null : form}
          buildings={buildings}
          onClose={() => setForm(null)}
          onSaved={(result) => {
            setForm(null)
            if (result.temporaryPassword) setCredentials(result)
            reload()
          }}
        />
      )}
      {status && (
        <EmployeeStatus
          employee={status}
          onClose={() => setStatus(null)}
          onSaved={() => {
            setStatus(null)
            reload()
          }}
        />
      )}
      {detail && (
        <ManagementDialog title={detail.fullName} onClose={() => setDetail(null)}>
          <dl className="grid gap-4 sm:grid-cols-2">
            {(
              [
                'employeeCode',
                'username',
                'email',
                'phone',
                'position',
                'department',
                'gender',
                'birthDate',
                'hiredDate',
                'address',
                'lastLoginAt',
              ] as const
            ).map((key) => (
              <div key={key}>
                <dt className="text-sm text-app-muted">
                  {t(`employees.${key === 'employeeCode' ? 'code' : key}`)}
                </dt>
                <dd>{detail[key] || '—'}</dd>
              </div>
            ))}
            <div>
              <dt>{t('employees.buildings')}</dt>
              <dd>{detail.buildings.map((item) => item.name).join(', ') || '—'}</dd>
            </div>
          </dl>
        </ManagementDialog>
      )}
      {importing && (
        <FacilityImportDialog
          kind="employees"
          onClose={() => setImporting(false)}
          onImported={reload}
        />
      )}
      {credentials && (
        <ManagementDialog
          title={t('employees.temporaryPassword')}
          onClose={() => setCredentials(null)}
        >
          <div className="space-y-4">
            <p>{t('employees.passwordNotice')}</p>
            <p className="select-all break-all rounded-lg bg-surface-muted p-3 font-mono">
              {credentials.employee.username}: {credentials.temporaryPassword}
            </p>
            <button
              className={managementButton}
              onClick={() =>
                void navigator.clipboard
                  .writeText(credentials.temporaryPassword ?? '')
                  .then(() => notify(t('employees.copied'), 'success'))
                  .catch(report)
              }
            >
              {t('employees.copy')}
            </button>
          </div>
        </ManagementDialog>
      )}
      <ConfirmDialog
        open={!!confirm}
        title={t(confirm?.action === 'delete' ? 'common.delete' : 'employees.resetPassword')}
        message={t(
          confirm?.action === 'delete' ? 'employees.deleteConfirm' : 'employees.resetConfirm',
          { name: confirm?.employee.fullName },
        )}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (!confirm) return
          setBusy(true)
          try {
            if (confirm.action === 'delete') await employeeApi.remove(confirm.employee.id)
            else setCredentials(await employeeApi.resetPassword(confirm.employee.id))
            setConfirm(null)
            reload()
          } catch (error) {
            report(error)
          } finally {
            setBusy(false)
          }
        }}
      />
      {permission && (
        <EmployeePermissionModal
          employee={permission.employee}
          permissions={permission.permissions}
          selectedCodes={permission.selected}
          saving={busy}
          onClose={() => {
            if (!busy) setPermission(null)
          }}
          onToggle={(code) =>
            setPermission({
              ...permission,
              selected: permission.selected.includes(code)
                ? permission.selected.filter((item) => item !== code)
                : [...permission.selected, code],
            })
          }
          onSave={async () => {
            setBusy(true)
            try {
              await accessControlApi.updateEmployeePermissions(
                permission.employee.id,
                permission.selected,
              )
              setPermission(null)
              reload()
            } catch (error) {
              report(error)
            } finally {
              setBusy(false)
            }
          }}
        />
      )}
    </div>
  )
}

function EmployeeForm({
  initial,
  buildings,
  onClose,
  onSaved,
}: {
  initial: Employee | null
  buildings: { id: string; name: string }[]
  onClose: () => void
  onSaved: (result: EmployeeCreated) => void
}) {
  const { t } = useTranslation(),
    { notify } = useAppStore(),
    [busy, setBusy] = useState(false)
  const [data, setData] = useState<EmployeeRequest>({
    username: initial?.username ?? '',
    fullName: initial?.fullName ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
    position: initial?.position ?? '',
    department: initial?.department ?? '',
    role: initial?.role ?? 'EMPLOYEE',
    gender: initial?.gender ?? null,
    birthDate: initial?.birthDate ?? null,
    hiredDate: initial?.hiredDate ?? null,
    address: initial?.address ?? '',
    buildingIds: initial?.buildings.map((item) => item.id) ?? [],
    password: null,
  })
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        ...data,
        password: data.password || null,
        email: data.email || null,
        phone: data.phone || null,
        gender: data.gender || null,
      }
      onSaved(
        initial
          ? { employee: await employeeApi.update(initial.id, payload), temporaryPassword: null }
          : await employeeApi.create(payload),
      )
    } catch (error) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <ManagementDialog
      title={t(initial ? 'employees.edit' : 'employees.add')}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
        {(
          [
            'username',
            'fullName',
            'email',
            'phone',
            'position',
            'department',
            'birthDate',
            'hiredDate',
            'address',
          ] as const
        ).map((field) => (
          <label key={field} className="text-sm">
            {t(`employees.${field}`)}
            <input
              className={managementInput}
              required={['username', 'fullName', 'position'].includes(field)}
              disabled={field === 'username' && !!initial}
              type={field === 'email' ? 'email' : field.endsWith('Date') ? 'date' : 'text'}
              maxLength={
                field === 'phone'
                  ? 20
                  : field === 'address'
                    ? 255
                    : field === 'fullName' || field === 'email'
                      ? 150
                      : 100
              }
              value={data[field] ?? ''}
              onChange={(event) => setData({ ...data, [field]: event.target.value || null })}
            />
          </label>
        ))}
        <label className="text-sm">
          {t('employees.gender')}
          <select
            className={managementInput}
            value={data.gender ?? ''}
            onChange={(event) => setData({ ...data, gender: event.target.value })}
          >
            <option value="">—</option>
            {['male', 'female', 'other'].map((value) => (
              <option key={value} value={value}>
                {t(`employees.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t('employees.role')}
          <select
            className={managementInput}
            value={data.role}
            onChange={(event) =>
              setData({ ...data, role: event.target.value as EmployeeRequest['role'] })
            }
          >
            <option value="EMPLOYEE">{t('employees.EMPLOYEE')}</option>
            <option value="ADMIN">{t('employees.ADMIN')}</option>
          </select>
        </label>
        {!initial && (
          <label className="text-sm">
            {t('employees.password')}
            <input
              className={managementInput}
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              value={data.password ?? ''}
              onChange={(event) => setData({ ...data, password: event.target.value })}
              placeholder={t('employees.generatePassword')}
            />
          </label>
        )}
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm">{t('employees.buildings')}</legend>
          <div className="grid max-h-40 grid-cols-2 gap-2 overflow-auto">
            {buildings.map((building) => (
              <label key={building.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={data.buildingIds.includes(building.id)}
                  onChange={(event) =>
                    setData({
                      ...data,
                      buildingIds: event.target.checked
                        ? [...data.buildingIds, building.id]
                        : data.buildingIds.filter((id) => id !== building.id),
                    })
                  }
                />
                {building.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2 sm:col-span-2">
          <button className={managementButton} disabled={busy}>
            {t('common.save')}
          </button>
          <button className={managementSecondary} type="button" disabled={busy} onClick={onClose}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </ManagementDialog>
  )
}

function EmployeeStatus({
  employee,
  onClose,
  onSaved,
}: {
  employee: Employee
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation(),
    { notify } = useAppStore(),
    [status, setStatus] = useState(employee.status),
    [reason, setReason] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <ManagementDialog
      title={`${t('employees.changeStatus')} · ${employee.fullName}`}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          try {
            await employeeApi.status(employee.id, status, reason)
            onSaved()
          } catch (error) {
            notify(t(getErrorMessage(error)), 'error')
          } finally {
            setBusy(false)
          }
        }}
      >
        <select
          className={managementInput}
          aria-label={t('employees.status')}
          value={status}
          onChange={(event) => setStatus(event.target.value as Employee['status'])}
        >
          {['active', 'on_leave', 'inactive'].map((value) => (
            <option key={value} value={value}>
              {t(`employees.${value}`)}
            </option>
          ))}
        </select>
        <label className="block text-sm">
          {t('employees.reason')}
          <textarea
            className={managementInput}
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <button className={managementButton} disabled={busy}>
          {t('common.save')}
        </button>
      </form>
    </ManagementDialog>
  )
}
