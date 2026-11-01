import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DetailDialog } from './DetailDialog'

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  wide: 'max-w-6xl',
}

type Props = {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  busy?: boolean
  size?: keyof typeof sizes
  className?: string
  bodyClassName?: string
  layerClassName?: string
  role?: 'dialog' | 'alertdialog'
}

/** Shared frame: fixed header and actions, with one scrollable content area. */
export function Modal({
  title,
  description,
  children,
  footer,
  onClose,
  busy = false,
  size = 'lg',
  className = '',
  bodyClassName = '',
  layerClassName,
  role = 'dialog',
}: Props) {
  const { t } = useTranslation()
  return (
    <DetailDialog
      title={title}
      onClose={() => {
        if (!busy) onClose()
      }}
      layerClassName={layerClassName}
      role={role}
    >
      <section className={`app-dialog-panel ${sizes[size]} ${className}`} aria-busy={busy}>
        <header className="app-dialog-header">
          <div className="min-w-0 flex-1">
            <h2 className="app-dialog-title">{title}</h2>
            {description && <div className="app-dialog-description">{description}</div>}
          </div>
          <button
            type="button"
            className="app-dialog-close"
            onClick={onClose}
            disabled={busy}
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </header>
        <div className={`app-dialog-body app-scrollbar ${bodyClassName}`}>{children}</div>
        {footer && <footer className="app-dialog-footer">{footer}</footer>}
      </section>
    </DetailDialog>
  )
}
