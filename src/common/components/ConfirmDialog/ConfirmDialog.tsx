import { LoaderCircle } from 'lucide-react'
import type { ConfirmDialogProps } from '../../types'
import { Modal } from '../Modal'
import { Button } from '../Button/button'

const styles = {
  info: { confirm: 'bg-primary text-on-primary' },
  warning: { confirm: 'bg-warning text-app' },
  danger: { confirm: 'bg-danger text-on-primary' },
}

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
  if (!open) return null
  const style = styles[tone]
  return (
    <Modal
      title={title}
      onClose={onCancel}
      busy={loading}
      size="sm"
      layerClassName="z-[80]"
      role="alertdialog"
      footer={
        <>
          <Button type="button" variant="secondary" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 font-semibold hover:opacity-90 ${style.confirm}`}
          >
            {loading && <LoaderCircle size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-app-muted whitespace-pre-line leading-6">{message}</p>
    </Modal>
  )
}
