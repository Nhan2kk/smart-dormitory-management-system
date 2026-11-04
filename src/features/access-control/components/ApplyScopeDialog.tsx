import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import { Modal } from '../../../common/components/Modal'

type Props = {
  open: boolean
  grantedCount: number
  saving: boolean
  onConfirm: (applyToUsers: boolean) => void
  onCancel: () => void
}

/** Asks whether permissions newly enabled on the Employee role go to every employee or to nobody yet. */
export function ApplyScopeDialog({ open, grantedCount, saving, onConfirm, onCancel }: Props) {
  const { t } = useTranslation()
  const [applyToUsers, setApplyToUsers] = useState(true)
  if (!open) return null
  const options = [
    {
      value: true,
      title: t('accessControl.applyScope.allTitle'),
      description: t('accessControl.applyScope.allDescription'),
    },
    {
      value: false,
      title: t('accessControl.applyScope.roleOnlyTitle'),
      description: t('accessControl.applyScope.roleOnlyDescription'),
    },
  ]
  return (
    <Modal
      title={t('accessControl.applyScope.title')}
      onClose={onCancel}
      busy={saving}
      size="sm"
      layerClassName="z-[80]"
      footer={
        <>
          <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>
            {t('accessControl.applyScope.cancel')}
          </Button>
          <Button type="button" disabled={saving} onClick={() => onConfirm(applyToUsers)}>
            {t('accessControl.applyScope.confirm')}
          </Button>
        </>
      }
    >
      <p className="text-app-muted mb-3 text-sm">
        {t('accessControl.applyScope.message', { count: grantedCount })}
      </p>
      <div role="radiogroup" className="space-y-2">
        {options.map((option) => (
          <label
            key={String(option.value)}
            className={`border-app-border flex cursor-pointer gap-3 rounded-lg border p-3 ${
              applyToUsers === option.value ? 'border-primary bg-primary/5' : ''
            }`}
          >
            <input
              type="radio"
              name="apply-scope"
              className="mt-1 shrink-0"
              checked={applyToUsers === option.value}
              disabled={saving}
              onChange={() => setApplyToUsers(option.value)}
            />
            <span>
              <span className="text-app block font-medium">{option.title}</span>
              <span className="text-app-muted block text-xs">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </Modal>
  )
}
