import { CheckCircle2, TriangleAlert, X, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { Toast } from '../../types'

type SystemToastProps = {
  toast: Toast | null
  onDismiss: () => void
}

const TOAST_STYLES = {
  success: { icon: CheckCircle2, accent: 'bg-success', surface: 'soft-success' },
  warning: { icon: TriangleAlert, accent: 'bg-warning', surface: 'soft-warning' },
  error: { icon: XCircle, accent: 'bg-danger', surface: 'soft-danger' },
} as const

export function SystemToast({ toast, onDismiss }: SystemToastProps) {
  const { t } = useTranslation()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(onDismiss, 4500)
    return () => window.clearTimeout(timer)
  }, [onDismiss, toast])

  if (!toast) return null

  const style = TOAST_STYLES[toast.type]
  const Icon = style.icon

  return (
    <section
      role="status"
      aria-live="polite"
      className="border-app-border bg-surface fixed top-20 right-5 z-[100] flex w-[360px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-lg border shadow-xl"
    >
      <div className={`w-1.5 shrink-0 ${style.accent}`} />
      <div className="flex min-w-0 flex-1 items-start gap-3 p-4">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${style.surface}`}>
          <Icon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-app text-sm font-bold">{t('common.notificationTitle')}</p>
          <p className="text-app-muted mt-1 text-sm leading-5">
            {t(toast.message, { defaultValue: toast.message })}
          </p>
        </div>
        <button
          type="button"
          aria-label={t('common.close')}
          onClick={onDismiss}
          className="text-app-muted interactive-muted -mt-1 -mr-1 rounded-md p-1.5"
        >
          <X size={17} />
        </button>
      </div>
    </section>
  )
}
