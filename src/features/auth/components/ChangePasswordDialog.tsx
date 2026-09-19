import { Eye, EyeOff, KeyRound, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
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
  const [showPasswords, setShowPasswords] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const closeDialog = useCallback(() => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowPasswords(false)
    setError(null)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) closeDialog()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [closeDialog, open, submitting])

  if (!open) return null

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    if (newPassword !== confirmPassword) {
      setError(t('auth.passwordMismatch'))
      return
    }
    setSubmitting(true)
    setError(null)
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
      setError(message)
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
    <div className="mobile-overlay fixed inset-0 z-[90] grid place-items-center p-4" onMouseDown={closeDialog}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        onMouseDown={(event) => event.stopPropagation()}
        className="border-app-border bg-surface w-full max-w-md rounded-2xl border p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="soft-primary grid h-11 w-11 shrink-0 place-items-center rounded-xl">
            <KeyRound size={21} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="change-password-title" className="text-app text-lg font-semibold">
              {t('auth.changePasswordTitle')}
            </h2>
            <p className="text-app-muted mt-1 text-sm leading-5">
              {t('auth.changePasswordDescription')}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            disabled={submitting}
            onClick={closeDialog}
            className="text-app-muted interactive-muted rounded-lg p-2 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={submit}>
          {fields.map((field) => (
            <label key={field.id} className="block" htmlFor={field.id}>
              <span className="text-app mb-1.5 block text-sm font-medium">{field.label}</span>
              <div className="focus-group border-app-border bg-surface-muted flex h-11 items-center rounded-xl border px-3">
                <input
                  id={field.id}
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete={field.autoComplete}
                  minLength={field.id === 'current-password' ? undefined : 8}
                  maxLength={72}
                  required
                  value={field.value}
                  onChange={(event) => field.setter(event.target.value)}
                  className="text-app min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </label>
          ))}
          <button
            type="button"
            onClick={() => setShowPasswords((current) => !current)}
            className="text-primary interactive-muted inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium"
          >
            {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
            {showPasswords ? t('auth.hidePassword') : t('auth.showPassword')}
          </button>
          <p className="text-app-muted text-xs leading-5">{t('auth.passwordPolicy')}</p>
          {error && <div className="soft-danger rounded-xl px-3 py-2.5 text-sm">{error}</div>}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={closeDialog}
              className="border-app-border text-app interactive-muted rounded-lg border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary text-on-primary rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? t('auth.changingPassword') : t('auth.changePasswordAction')}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
