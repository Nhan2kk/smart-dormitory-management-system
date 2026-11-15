import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { FileText, ImagePlus, Landmark, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, PriceDifferencePreview, RefundRecipientCard } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { AttachmentRecord, RefundRecipient } from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import type {
  RoomTransferPricePreview,
  RoomTransferRefundProof,
} from '../api/room-transfer-request.api'
import { RequiredMark } from '../../../common/components/RequiredMark'

const MAX_PROOFS = 5

/**
 * Modal bắt buộc BQL nhập chứng từ đã hoàn trả tiền thừa cho sinh viên (phòng mới rẻ hơn) trước khi
 * phê duyệt yêu cầu chuyển phòng. Chỉ cho gửi khi đã tick xác nhận và đính kèm ≥ 1 chứng từ.
 * `mode` chỉ đổi tiêu đề/nút: "approve" (phê duyệt) hoặc "markRefunded" (xác nhận hoàn trả sau).
 */
export function RefundProofModal({
  mode,
  refundAmount,
  pricePreview,
  recipient,
  money,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  mode: 'approve' | 'markRefunded'
  refundAmount: number
  pricePreview: RoomTransferPricePreview | null
  recipient?: RefundRecipient | null
  money: (value: number) => string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (refund: RoomTransferRefundProof) => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [proofs, setProofs] = useState<AttachmentRecord[]>([])
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const handleFiles = async (files: File[]) => {
    const remaining = MAX_PROOFS - proofs.length
    if (remaining <= 0 || !files.length) return
    setIsUploading(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, remaining))
      setProofs((current) => [...current, ...uploaded])
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsUploading(false)
    }
  }

  const canSubmit = confirmed && proofs.length > 0 && !isUploading && !isSubmitting

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
              <Landmark size={18} />
            </span>
            <div>
              <h2 className="text-app text-[16px] font-semibold">
                {t(`roomTransfer.refundProofModal.${mode}Title`)}
              </h2>
              <p className="text-app-muted mt-0.5">{t('roomTransfer.refundProofModal.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="border-app-border bg-surface-muted rounded-lg border p-3">
            <p className="text-app-muted">{t('roomTransfer.refundProofModal.amountLabel')}</p>
            <p className="text-app text-xl font-semibold">{money(refundAmount)}</p>
          </div>
          {pricePreview && (
            <PriceDifferencePreview preview={pricePreview} money={money} audience="admin" />
          )}
          <RefundRecipientCard recipient={recipient ?? pricePreview?.recipient ?? null} />

          <div>
            <p className="text-app mb-1.5 font-semibold">
              {t('roomTransfer.refundProofModal.proofLabel')}
              <RequiredMark />
            </p>
            <label
              className={`border-primary text-primary flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-3 font-semibold ${proofs.length >= MAX_PROOFS ? 'pointer-events-none opacity-50' : ''}`}
            >
              <ImagePlus size={17} />
              {isUploading
                ? t('common.loading', { defaultValue: 'Đang tải...' })
                : t('roomTransfer.refundProofModal.upload')}
              <input
                type="file"
                accept="image/png,image/jpeg,application/pdf"
                multiple
                disabled={isUploading || proofs.length >= MAX_PROOFS}
                className="hidden"
                onChange={(event) => {
                  void handleFiles(Array.from(event.target.files ?? []))
                  event.target.value = ''
                }}
              />
            </label>
            <p className="text-app-muted mt-1">
              {t('roomTransfer.refundProofModal.uploadHint', { max: MAX_PROOFS })}
            </p>
            {proofs.length > 0 && (
              <ul className="mt-2 space-y-2">
                {proofs.map((proof) => (
                  <li
                    key={proof.id}
                    className="border-app-border flex items-center gap-2 rounded-lg border p-2"
                  >
                    {proof.kind === 'image' ? (
                      <img
                        src={proof.url}
                        alt={proof.name}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="soft-danger grid h-10 w-10 shrink-0 place-items-center rounded-lg">
                        <FileText size={16} />
                      </span>
                    )}
                    <FilePreviewLink
                      href={proof.url}
                      fileName={proof.name}
                      className="min-w-0 flex-1"
                    >
                      <span className="text-app block truncate font-medium">{proof.name}</span>
                      <span className="text-app-muted block">{proof.size}</span>
                    </FilePreviewLink>
                    <button
                      type="button"
                      onClick={() =>
                        setProofs((current) => current.filter((item) => item.id !== proof.id))
                      }
                      aria-label={t('common.delete')}
                      className="text-app-muted interactive-muted rounded-lg p-1"
                    >
                      <X size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('roomTransfer.refundProofModal.noteLabel')}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('roomTransfer.refundProofModal.notePlaceholder')}
              rows={2}
              maxLength={300}
              className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
            />
          </label>

          <label className="border-app-border bg-surface-muted text-app flex items-start gap-2 rounded-lg border p-3">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="accent-primary mt-0.5"
            />
            <span>
              {t('roomTransfer.refundProofModal.confirmLabel', { amount: money(refundAmount) })}
            </span>
          </label>
        </div>

        <div className="border-app-border flex shrink-0 items-center justify-end gap-2 border-t p-4">
          {!canSubmit && !isSubmitting && (
            <p className="text-app-muted mr-auto">
              {t('roomTransfer.refundProofModal.requiredHint')}
            </p>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={!canSubmit}
            onClick={() =>
              onSubmit({ proofAttachmentIds: proofs.map((item) => item.id), note: note.trim() })
            }
          >
            {t(`roomTransfer.refundProofModal.${mode}Submit`)}
          </Button>
        </div>
      </div>
    </div>
  )
}
