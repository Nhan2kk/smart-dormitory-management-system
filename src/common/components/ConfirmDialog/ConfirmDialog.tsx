import { CircleAlert, Info, TriangleAlert, X } from 'lucide-react'
import { useEffect } from 'react'
import type { ConfirmDialogProps } from '../../types'

const DIALOG_STYLES = {
  info: {
    icon: Info,
    iconSurface: 'soft-primary',
    confirm: 'bg-primary text-on-primary hover:opacity-90',
  },
  warning: {
    icon: TriangleAlert,
    iconSurface: 'soft-warning',
    confirm: 'bg-warning text-app hover:opacity-90',
  },
  danger: {
    icon: CircleAlert,
    iconSurface: 'soft-danger',
    confirm: 'bg-danger text-on-primary hover:opacity-90',
  },
} as const

export function ConfirmDialog({
  open,
  tone = 'info',
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [loading, onCancel, open])

  if (!open) return null
  const style = DIALOG_STYLES[tone]
  const Icon = style.icon

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] grid place-items-center p-5"
      onMouseDown={onCancel}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onMouseDown={(event) => event.stopPropagation()}
        className="border-app-border bg-surface w-full max-w-md rounded-xl border p-5 shadow-xl"
      >
        <div className="flex items-start gap-4">
          <span
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${style.iconSurface}`}
          >
            <Icon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="text-app text-[18px] font-semibold">
              {title}
            </h2>
            <p id="confirm-dialog-message" className="text-app-muted mt-2 text-sm leading-6">
              {message}
            </p>
          </div>
          <button
            type="button"
            aria-label={cancelLabel}
            disabled={loading}
            onClick={onCancel}
            className="text-app-muted interactive-muted -mt-1 -mr-1 rounded-lg p-2 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="border-app-border text-app interactive-muted rounded-lg border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${style.confirm}`}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
