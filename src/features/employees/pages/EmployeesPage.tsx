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
  formInputClass,
} from '../../../common/components/FormDialog/FormDialog'
import { ManagementDialog, managementButton } from '../../../common/components/ManagementDialog'
import { FacilityImportDialog } from '../../../common/components/FacilityImportDialog'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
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
  const { employees, total, statistics, loading, reload } = useEmployees(query)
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
          <SearchToolbar<Pick<EmployeeSearch, 'role'>>
            inline
            className="border-app-border shrink-0 border-b px-4 py-3"
            keyword={query.keyword}
            onSearch={(keyword) => setQuery((current) => ({ ...current, keyword, page: 0 }))}
            placeholder={t('employees.search')}
            filters={{ role: query.role }}
            defaultFilters={{ role: '' }}
            onApply={(filters) => setQuery((current) => ({ ...current, ...filters, page: 0 }))}
            activeChips={[
              ...(query.role
                ? [{ key: 'role' as const, label: t(`employees.${query.role}`) }]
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
            sort={
              query.sortBy && query.sortDirection
                ? { key: query.sortBy, order: query.sortDirection }
                : null
            }
            onSortChange={(sort) =>
              setQuery((current) => ({
                ...current,
                sortBy: sort?.key,
                sortDirection: sort?.order,
                page: 0,
              }))
            }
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
            {(['employeeCode', 'department', 'lastLoginAt'] as const).map((key) => (
              <div key={key}>
                <dt className="text-sm text-app-muted">
                  {t(`employees.${key === 'employeeCode' ? 'code' : key}`)}
                </dt>
                <dd>{detail[key] || '—'}</dd>
              </div>
            ))}
            <div>
              <dt className="text-sm text-app-muted">{t('employees.role')}</dt>
              <dd>{t(`employees.${detail.role}`)}</dd>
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
  onClose,
  onSaved,
}: {
  initial: Employee | null
  onClose: () => void
  onSaved: (result: EmployeeCreated) => void
}) {
  const { t } = useTranslation(),
    { notify } = useAppStore(),
    [busy, setBusy] = useState(false)
  const [data, setData] = useState<EmployeeRequest>({
    employeeCode: initial?.employeeCode ?? '',
    fullName: initial?.fullName ?? '',
    role: initial?.role ?? 'EMPLOYEE',
    department: initial?.department ?? '',
  })
  const submit = async () => {
    setBusy(true)
    try {
      const payload = {
        ...data,
        employeeCode: initial ? undefined : data.employeeCode?.trim() || undefined,
        fullName: data.fullName.trim(),
        department: data.department?.trim() ?? '',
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
    <FormDialog
      title={t(initial ? 'employees.edit' : 'employees.add')}
      onClose={onClose}
      onSubmit={() => void submit()}
      submitLabel={t('common.save')}
      saving={busy}
      note={initial ? undefined : t('employees.accountHint')}
    >
      <FormField label={t('employees.code')}>
        <input
          type="text"
          maxLength={30}
          pattern="[A-Za-z0-9._\-]{3,30}"
          title={t('employees.codeHint')}
          placeholder={initial ? undefined : t('employees.codePlaceholder')}
          disabled={Boolean(initial)}
          value={data.employeeCode ?? ''}
          onChange={(event) => setData({ ...data, employeeCode: event.target.value })}
          className={formInputClass}
        />
      </FormField>
      <FormField label={t('employees.fullName')} required wide>
        <input
          type="text"
          maxLength={150}
          required
          value={data.fullName}
          onChange={(event) => setData({ ...data, fullName: event.target.value })}
          className={formInputClass}
        />
      </FormField>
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
      <FormField label={t('employees.department')}>
        <input
          type="text"
          maxLength={100}
          placeholder={t('employees.departmentPlaceholder')}
          value={data.department ?? ''}
          onChange={(event) => setData({ ...data, department: event.target.value })}
          className={formInputClass}
        />
      </FormField>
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
