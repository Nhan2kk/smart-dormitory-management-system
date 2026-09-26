import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'

/** BQL giải phóng giường ngay dù còn nợ hoặc chưa đến ngày trả phòng; bắt buộc nhập lý do (≤ 500 ký tự). */
export function CheckoutForceCompleteModal({
  isSubmitting,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (reason: string) => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface w-full max-w-md rounded-xl border p-5 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
            <CheckCircle2 size={18} />
          </span>
          <h2 className="text-app text-[16px] font-semibold">
            {t('roomCheckout.forceCompleteModal.title')}
          </h2>
        </div>
        <p className="text-app-muted mt-2">{t('roomCheckout.forceCompleteModal.hint')}</p>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t('roomCheckout.forceCompleteModal.reasonPlaceholder')}
          rows={3}
          maxLength={500}
          className="border-app-border bg-surface-muted text-app focus-token mt-3 w-full resize-none rounded-lg border p-3"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => onSubmit(reason.trim())} disabled={isSubmitting || !reason.trim()}>
            {t('roomCheckout.actions.forceComplete')}
          </Button>
        </div>
      </div>
    </div>
  )
}
