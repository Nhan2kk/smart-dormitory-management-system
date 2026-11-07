import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Plus, Upload, UserCheck, UserRoundCog, UserX } from 'lucide-react'
import {
  ConfirmDialog,
  Button,
  PageSkeleton,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  TabButton,
  RefreshButton,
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
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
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
import { EmployeeTable } from '../components/EmployeeTable'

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
  const ready = useFirstLoad(loading)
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
  const share = (value: number | undefined) =>
    statistics
      ? t('employees.shareOfTotal', {
          percent: statistics.total > 0 ? Math.round(((value ?? 0) / statistics.total) * 100) : 0,
        })
      : t('employees.statisticsScope')
  const statCards = [
    {
      key: 'total',
      value: statistics?.total,
      icon: UserRoundCog,
      tone: 'blue' as const,
      note: t('employees.statisticsScope'),
    },
    {
      key: 'active',
      value: statistics?.active,
      icon: UserCheck,
      tone: 'green' as const,
      note: share(statistics?.active),
    },
    {
      key: 'onLeave',
      value: statistics?.onLeave,
      icon: CalendarDays,
      tone: 'orange' as const,
      note: share(statistics?.onLeave),
    },
    {
      key: 'inactive',
      value: statistics?.inactive,
      icon: UserX,
      tone: 'violet' as const,
      note: share(statistics?.inactive),
    },
  ]
  if (!ready)
    return (
      <PageSkeleton className="flex min-h-full flex-col gap-3 md:h-full md:min-h-0 md:overflow-hidden">
        <SkeletonPageHeader
          title={t('employees.title')}
          actions={['w-36', 'w-28']}
          className="h-14"
        />
        <SkeletonStatCards count={4} size="sm" />
        <SkeletonTablePanel toolbar tabs={4} columns={9} className="md:flex-1" />
      </PageSkeleton>
    )
  return (
    <>
      <section className="flex min-h-full w-full flex-col gap-3 md:h-full md:min-h-0 md:overflow-hidden">
        <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2">
          <h1 className="text-app text-[22px] font-semibold">{t('employees.title')}</h1>
          <div className="app-page-actions flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              onClick={() => setForm('new')}
              className="flex items-center gap-2"
            >
              <Plus size={16} />
              {t('employees.add')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setImporting(true)}
              className="flex items-center gap-2"
            >
              <Upload size={16} />
              {t('imports.open')}
            </Button>
            <RefreshButton onClick={() => void reload()} loading={loading} />
          </div>
        </header>
        <StatCardGrid count={4}>
          {statCards.map((card) => (
            <StatCard
              key={card.key}
              size="sm"
              icon={card.icon}
              tone={card.tone}
              label={t(`employees.${card.key}`)}
              value={card.value ?? '—'}
              note={{ text: card.note }}
              loading={loading && !statistics}
            />
          ))}
        </StatCardGrid>
        <div className="border-app-border bg-surface flex flex-none flex-col overflow-visible rounded-xl border shadow-sm md:min-h-0 md:flex-1 md:overflow-hidden">
          <SearchToolbar<Pick<EmployeeSearch, 'role' | 'buildingId'>>
            inline
            className="border-app-border shrink-0 border-b px-4 py-3"
            keyword={query.keyword}
            onSearch={(keyword) => setQuery((current) => ({ ...current, keyword, page: 0 }))}
            placeholder={t('employees.search')}
            filters={{ role: query.role, buildingId: query.buildingId }}
            defaultFilters={{ role: '', buildingId: '' }}
            onApply={(filters) => setQuery((current) => ({ ...current, ...filters, page: 0 }))}
            activeChips={[
              ...(query.role
                ? [{ key: 'role' as const, label: t(`employees.${query.role}`) }]
                : []),
              ...(query.buildingId
                ? [
                    {
                      key: 'buildingId' as const,
                      label:
                        buildings.find((building) => building.id === query.buildingId)?.name ??
                        query.buildingId,
                    },
                  ]
                : []),
            ]}
            renderFields={(draft, setField) => (
              <>
                <SearchSelect
                  label={t('employees.role')}
                  value={draft.role}
                  onChange={(value) => setField('role', value)}
                  options={[
                    { value: '', label: t('employees.allRoles') },
                    ...['ADMIN', 'EMPLOYEE'].map((role) => ({
                      value: role,
                      label: t(`employees.${role}`),
                    })),
                  ]}
                />
                <SearchSelect
                  label={t('employees.buildings')}
                  value={draft.buildingId}
                  onChange={(value) => setField('buildingId', value)}
                  options={[
                    { value: '', label: t('employees.allBuildings') },
                    ...buildings.map((building) => ({ value: building.id, label: building.name })),
                  ]}
                />
              </>
            )}
          />
          <div
            role="tablist"
            className="app-scrollbar border-app-border flex shrink-0 overflow-x-auto border-b px-2"
            aria-label={t('employees.status')}
          >
            {['', 'active', 'on_leave', 'inactive'].map((value) => (
              <TabButton
                key={value}
                active={query.status === value}
                onClick={() => setQuery((current) => ({ ...current, status: value, page: 0 }))}
              >
                {t(value ? `employees.${value}` : 'employees.all')}
              </TabButton>
            ))}
          </div>
          <EmployeeTable
            employees={employees}
            currentPage={query.page + 1}
            pageSize={query.size}
            totalItems={total}
            isLoading={loading}
            onPageChange={(page) => setQuery((current) => ({ ...current, page: page - 1 }))}
            onPageSizeChange={(size) => setQuery((current) => ({ ...current, size, page: 0 }))}
            onView={setDetail}
            onEdit={setForm}
            onChangeStatus={setStatus}
            onResetPassword={(employee) => setConfirm({ employee, action: 'reset' })}
            onPermissions={(employee) => void openPermissions(employee)}
            onDelete={(employee) => setConfirm({ employee, action: 'delete' })}
          />
        </div>
      </section>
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
        tone={confirm?.action === 'delete' ? 'danger' : 'warning'}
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
    </>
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
