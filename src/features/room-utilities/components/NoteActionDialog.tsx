import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import { DialogShell } from './RoomUtilityDialogs'

/**
 * Hộp thoại xác nhận một thao tác của BQL kèm ghi chú bắt buộc (tạm ngưng / khôi phục dịch vụ, thu
 * hồi lỗi, xử lý đề nghị kỷ luật). Lỗi API hiện bằng toast.
 */
export function NoteActionDialog({
  title,
  icon,
  hint,
  noteLabel,
  placeholder,
  minLength,
  confirmLabel,
  successMessage,
  danger = false,
  onSubmit,
  onClose,
  onDone,
}: {
  title: string
  icon: ReactNode
  hint: string
  noteLabel: string
  placeholder?: string
  minLength: number
  confirmLabel: string
  successMessage: string
  danger?: boolean
  onSubmit: (note: string) => Promise<unknown>
  onClose: () => void
  onDone: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await onSubmit(note.trim())
      notify(successMessage, 'success')
      onDone()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <DialogShell
      title={title}
      icon={icon}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || note.trim().length < minLength}
            className={danger ? 'bg-danger' : undefined}
          >
            {busy ? t('roomUtility.loading') : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="soft-warning rounded-lg p-3">{hint}</p>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">{noteLabel}</span>
        <textarea
          value={note}
          rows={3}
          maxLength={1000}
          onChange={(event) => setNote(event.target.value)}
          placeholder={placeholder}
          className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
        />
        <span className="text-app-muted mt-1 block text-right text-[12px]">
          {note.trim().length}/{minLength}+
        </span>
      </label>
    </DialogShell>
  )
}
