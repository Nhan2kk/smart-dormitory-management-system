import { useTranslation } from 'react-i18next'
import type { LoadingOverlayProps } from '../../types/loading-overlay.type'
import './LoadingOverlay.css'

const MODE_CLASS = {
  inline: 'relative min-h-44 w-full',
  overlay: 'absolute inset-0 z-40 min-h-44 bg-surface/90 backdrop-blur-sm',
  fullscreen: 'fixed inset-0 z-50 min-h-screen bg-canvas/90 backdrop-blur-sm',
} as const

export function LoadingOverlay({
  visible = true,
  title,
  description,
  mode = 'inline',
  showDots = false,
  className = '',
}: LoadingOverlayProps) {
  const { t } = useTranslation()

  if (!visible) return null

  const accessibleLabel = title ?? t('common.loading')

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`text-app flex items-center justify-center p-5 ${MODE_CLASS[mode]} ${className}`}
    >
      <div className="flex max-w-sm flex-col items-center text-center">
        <div aria-hidden="true" className="relative flex size-20 items-center justify-center">
          <span className="bg-primary/10 absolute inset-0 rounded-full" />
          <span className="loading-overlay-pulse-wave bg-primary/15 absolute inset-0 rounded-full" />
          <span className="bg-primary/20 relative flex size-14 items-center justify-center rounded-full">
            <span className="loading-overlay-pulse-core bg-primary size-8 rounded-full" />
          </span>
        </div>
        <p className="mt-4 text-sm font-semibold">{accessibleLabel}</p>
        {description && <p className="text-app-muted mt-1 text-[13px]">{description}</p>}
        {showDots && (
          <div aria-hidden="true" className="mt-4 flex items-center gap-2">
            <span className="loading-overlay-dot bg-primary/60 size-1.5 rounded-full" />
            <span className="loading-overlay-dot bg-primary/80 size-1.5 rounded-full" />
            <span className="loading-overlay-dot bg-primary size-1.5 rounded-full" />
          </div>
        )}
      </div>
    </div>
  )
}
