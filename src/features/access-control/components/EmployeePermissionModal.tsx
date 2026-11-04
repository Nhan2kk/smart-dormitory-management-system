import { permissionLabel, permissionGroupLabel } from '../utils/permission-label'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import type { PermissionDto, UserAccessDto } from '../api/access-control.api'

type EmployeePermissionModalProps = {
  employee: UserAccessDto
  permissions: PermissionDto[]
  selectedCodes: string[]
  saving: boolean
  onToggle: (code: string) => void
  onClose: () => void
  onSave: () => void
}

export function EmployeePermissionModal({
  employee,
  permissions,
  selectedCodes,
  saving,
  onToggle,
  onClose,
  onSave,
}: EmployeePermissionModalProps) {
  const { t } = useTranslation()
  const groupedPermissions = permissions
    .filter((permission) => permission.code !== 'ai.cau_hinh')
    .reduce<Record<string, PermissionDto[]>>((groups, permission) => {
      ;(groups[permission.group] ??= []).push(permission)
      return groups
    }, {})

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-permission-title"
        className="border-app-border bg-surface flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 id="employee-permission-title" className="text-app text-[18px] font-semibold">
              {t('accessControl.permissionModal.userTitle')}
            </h2>
            <p className="text-app-muted mt-1">
              {employee.fullName} · {employee.username}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-app-muted interactive-muted rounded-lg p-2 disabled:opacity-50"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>
        <div className="soft-primary m-4 mb-0 rounded-lg p-3">
          {t('accessControl.permissionModal.scopeNotice', {
            role: t('accessControl.roles.staff'),
          })}
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {Object.entries(groupedPermissions).map(([group, items]) => (
            <section key={group} className="border-app-border overflow-hidden rounded-lg border">
              <h3 className="bg-surface-muted text-app border-app-border border-b px-3 py-2.5 text-sm font-semibold">
                {permissionGroupLabel(group, t)}
              </h3>
              <div className="grid gap-2 p-3 md:grid-cols-2">
                {items.map((permission) => (
                  <label
                    key={permission.code}
                    className="border-app-border bg-surface-muted flex items-center gap-3 rounded-lg border p-3 text-left"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCodes.includes(permission.code)}
                      disabled={saving}
                      onChange={() => onToggle(permission.code)}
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
            </section>
          ))}
        </div>
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? t('accessControl.actions.saving') : t('accessControl.actions.save')}
          </Button>
        </div>
      </section>
    </div>
  )
}
