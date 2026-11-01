import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import { Modal } from '../../../common/components/Modal'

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
    <Modal
      title={t('roomCheckout.forceCompleteModal.title')}
      onClose={onClose}
      busy={isSubmitting}
      size="sm"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            onClick={() => onSubmit(reason.trim())}
            disabled={isSubmitting || !reason.trim()}
          >
            {t('roomCheckout.actions.forceComplete')}
          </Button>
        </>
      }
    >
      <p className="text-app-muted mt-2">{t('roomCheckout.forceCompleteModal.hint')}</p>
      <textarea
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder={t('roomCheckout.forceCompleteModal.reasonPlaceholder')}
        rows={3}
        maxLength={500}
        className="border-app-border bg-surface-muted text-app focus-token mt-3 w-full resize-none rounded-lg border p-3"
      />
    </Modal>
  )
}
