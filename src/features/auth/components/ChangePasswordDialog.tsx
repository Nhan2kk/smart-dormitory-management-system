import { Eye, EyeOff } from 'lucide-react'
import { useCallback, useId, useState, type FormEvent } from 'react'
import { Modal } from '../../../common/components/Modal'
import { Button } from '../../../common/components/Button/button'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { changePassword } from '../api/auth.api'

type ChangePasswordDialogProps = {
  open: boolean
  accessToken: string
  onClose: () => void
  onSuccess: () => void
}

export function ChangePasswordDialog({
  open,
  accessToken,
  onClose,
  onSuccess,
}: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({})
  const [submitting, setSubmitting] = useState(false)
  const formId = useId()

  const closeDialog = useCallback(() => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setVisibleFields({})
    onClose()
  }, [onClose])

  if (!open) return null

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    if (newPassword !== confirmPassword) {
      notify(t('auth.passwordMismatch'), 'error')
      return
    }
    setSubmitting(true)
    try {
      await changePassword({ currentPassword, newPassword, confirmPassword }, accessToken)
      notify(t('auth.changePasswordSuccess'), 'success')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onSuccess()
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : t('auth.changePasswordError')
      notify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const fields = [
    {
      id: 'current-password',
      label: t('auth.currentPassword'),
      value: currentPassword,
      setter: setCurrentPassword,
      autoComplete: 'current-password',
    },
    {
      id: 'new-password',
      label: t('auth.newPassword'),
      value: newPassword,
      setter: setNewPassword,
      autoComplete: 'new-password',
    },
    {
      id: 'confirm-password',
      label: t('auth.confirmPassword'),
      value: confirmPassword,
      setter: setConfirmPassword,
      autoComplete: 'new-password',
    },
  ]

  return (
    <Modal
      title={t('auth.changePasswordTitle')}
      description={t('auth.changePasswordDescription')}
      onClose={closeDialog}
      busy={submitting}
      size="sm"
      layerClassName="z-[90]"
      footer={
        <>
          <Button type="button" variant="secondary" disabled={submitting} onClick={closeDialog}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={submitting}>
            {t(submitting ? 'auth.changingPassword' : 'auth.changePasswordAction')}
          </Button>
        </>
      }
    >
      <form id={formId} className="space-y-4" onSubmit={submit}>
        {fields.map((field) => (
          <label key={field.id} className="block" htmlFor={field.id}>
            <span className="text-app mb-1.5 block text-sm font-medium">{field.label}</span>
            {/* Ô nhập dùng chung `.form-input` (cùng viền, nền, focus với các form khác); con mắt nằm trong ô. */}
            <div className="relative">
              <input
                id={field.id}
                type={visibleFields[field.id] ? 'text' : 'password'}
                autoComplete={field.autoComplete}
                minLength={field.id === 'current-password' ? undefined : 8}
                maxLength={72}
                required
                value={field.value}
                onChange={(event) => field.setter(event.target.value)}
                className="form-input pr-10 text-sm"
              />
              <button
                type="button"
                aria-label={visibleFields[field.id] ? t('auth.hidePassword') : t('auth.showPassword')}
                className="text-app-muted hover:text-primary absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg p-1.5 transition"
                onClick={() => setVisibleFields((current) => ({ ...current, [field.id]: !current[field.id] }))}
              >
                {visibleFields[field.id] ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
        ))}
        <p className="text-app-muted text-xs leading-5">{t('auth.passwordPolicy')}</p>
      </form>
    </Modal>
  )
}
