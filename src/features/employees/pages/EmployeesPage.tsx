import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Upload, UserCheck, UserRoundCog, UserX } from 'lucide-react'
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
  Dropdown,
} from '../../../common/components'
import {
  FormDialog,
  FormField,
  FormSection,
  formInputClass,
} from '../../../common/components/FormDialog/FormDialog'
import { ManagementDialog, managementButton } from '../../../common/components/ManagementDialog'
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
        <SkeletonStatCards count={3} size="sm" />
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
        <StatCardGrid count={3}>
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
            {['', 'active', 'inactive'].map((value) => (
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
        <ManagementDialog title={t('employees.account')} onClose={() => setCredentials(null)}>
          <div className="space-y-4">
            <p>{t('employees.passwordNotice')}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-surface-muted p-3">
              <dt className="text-sm text-app-muted">{t('employees.username')}</dt>
              <dd className="select-all font-mono">{credentials.employee.username}</dd>
              <dt className="text-sm text-app-muted">{t('employees.password')}</dt>
              <dd className="select-all font-mono">{credentials.temporaryPassword}</dd>
            </dl>
            <button
              className={managementButton}
              onClick={() =>
                void navigator.clipboard
                  .writeText(
                    `${credentials.employee.username} / ${credentials.temporaryPassword ?? ''}`,
                  )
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
  })
  const submit = async () => {
    setBusy(true)
    try {
      const payload = {
        ...data,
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
  const input = (
    field: Exclude<keyof EmployeeRequest, 'role' | 'gender' | 'buildingIds'>,
    props: { type?: string; maxLength?: number; required?: boolean } = {},
  ) => (
    <input
      type={props.type ?? 'text'}
      maxLength={props.maxLength}
      required={props.required}
      value={data[field] ?? ''}
      onChange={(event) => setData({ ...data, [field]: event.target.value || null })}
      className={formInputClass}
    />
  )
  return (
    <FormDialog
      title={t(initial ? 'employees.edit' : 'employees.add')}
      onClose={onClose}
      onSubmit={() => void submit()}
      submitLabel={t('common.save')}
      saving={busy}
      note={initial ? undefined : t('employees.accountHint')}
    >
      <FormSection>{t('employees.personal')}</FormSection>
      <FormField label={t('employees.fullName')} required>
        {input('fullName', { maxLength: 150, required: true })}
      </FormField>
      <FormField label={t('employees.gender')}>
        <Dropdown
          value={data.gender ?? ''}
          placeholder={t('students.createDialog.chooseGender')}
          onChange={(value) => setData({ ...data, gender: value })}
          options={(['male', 'female', 'other'] as const).map((value) => ({
            value,
            label: t(`employees.${value}`),
          }))}
        />
      </FormField>
      <FormField label={t('employees.birthDate')}>{input('birthDate', { type: 'date' })}</FormField>
      <FormField label={t('employees.phone')}>{input('phone', { maxLength: 20 })}</FormField>
      <FormField label={t('employees.email')}>
        {input('email', { type: 'email', maxLength: 150 })}
      </FormField>
      <FormField label={t('employees.address')}>{input('address', { maxLength: 255 })}</FormField>

      <FormSection>{t('employees.work')}</FormSection>
      <FormField label={t('employees.position')} required>
        {input('position', { maxLength: 100, required: true })}
      </FormField>
      <FormField label={t('employees.department')}>
        {input('department', { maxLength: 100 })}
      </FormField>
      <FormField label={t('employees.hiredDate')}>{input('hiredDate', { type: 'date' })}</FormField>
      <FormField label={t('employees.role')} required>
        <Dropdown
          value={data.role}
          onChange={(value) => setData({ ...data, role: value as EmployeeRequest['role'] })}
          options={(['EMPLOYEE', 'ADMIN'] as const).map((value) => ({
            value,
            label: t(`employees.${value}`),
          }))}
        />
      </FormField>
      <div className="col-span-full flex flex-col gap-1 text-[13px]">
        <span className="text-app font-medium">{t('employees.buildings')}</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {buildings.map((building) => (
            <label
              key={building.id}
              className="border-app-border text-app flex items-center gap-2 rounded-lg border px-3 py-2"
            >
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
      </div>
    </FormDialog>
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
  const submit = async () => {
    setBusy(true)
    try {
      await employeeApi.status(employee.id, status, reason)
      onSaved()
    } catch (error) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <FormDialog
      title={`${t('employees.changeStatus')} · ${employee.fullName}`}
      onClose={onClose}
      onSubmit={() => void submit()}
      submitLabel={t('common.save')}
      saving={busy}
      columns={1}
    >
      <FormField label={t('employees.status')} required>
        <Dropdown
          value={status}
          onChange={(value) => setStatus(value as Employee['status'])}
          options={(['active', 'inactive'] as const).map((value) => ({
            value,
            label: t(`employees.${value}`),
          }))}
        />
      </FormField>
      <FormField label={t('employees.reason')} required>
        <textarea
          className={`${formInputClass} resize-none`}
          rows={3}
          maxLength={500}
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </FormField>
    </FormDialog>
  )
}
