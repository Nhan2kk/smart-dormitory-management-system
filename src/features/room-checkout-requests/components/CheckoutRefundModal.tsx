import { FileText, ImagePlus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, RefundRecipientCard } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { AttachmentRecord, RoomCheckoutRequest } from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import type { RoomCheckoutApproveBody } from '../api/room-checkout-request.api'
import { RequiredMark } from '../../../common/components/RequiredMark'

const MAX_PROOFS = 5

/**
 * Modal hoàn tiền & duyệt trả phòng (sau khi đã kiểm tra tài sản và sinh viên không còn khoản phải
 * nộp). Hiển thị đủ thông tin sinh viên, phòng, yêu cầu và tài khoản nhận tiền như modal chuyển
 * phòng; số tiền lấy từ kết quả BE đã tính lúc kiểm tra. Khi KTX phải chi trả (> 0) thì bắt buộc
 * chứng từ + tick xác nhận; nếu không có khoản nào thì chỉ cần xác nhận duyệt.
 */
export function CheckoutRefundModal({
  request,
  money,
  formatDate,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  request: RoomCheckoutRequest
  money: (value: number) => string
  formatDate: (value: string) => string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (body: RoomCheckoutApproveBody) => Promise<void>
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [proofs, setProofs] = useState<AttachmentRecord[]>([])
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const payout = request.refundPayoutAmount ?? 0
  const needsProof = payout > 0
  const canSubmit =
    !isSubmitting && !isUploading && (!needsProof || (confirmed && proofs.length > 0))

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

  const rows: [string, string][] = [
    [
      t('roomCheckout.details.currentRoom'),
      `${request.building} · ${request.floor} · ${request.room} · ${t('common.bedValue', { code: request.bed })}`,
    ],
    [t('roomCheckout.details.expectedDate'), formatDate(request.expectedCheckoutDate)],
    [
      t('roomCheckout.details.inspectionDate'),
      request.inspectionDate ? formatDate(request.inspectionDate) : '—',
    ],
    [t('roomCheckout.details.reason'), request.reason],
  ]
  const amounts: [string, number | null][] = [
    [t('roomCheckout.details.rentRefundAmount'), request.rentRefundAmount],
    [t('roomCheckout.details.compensationAmount'), request.compensationAmount],
    [t('roomCheckout.details.debtOffsetAmount'), request.debtOffsetAmount],
  ]

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-app text-[18px] font-semibold">
              {t('roomCheckout.refundModal.title')}
            </h2>
            <p className="text-app-muted mt-0.5">
              {needsProof
                ? t('roomCheckout.refundModal.subtitlePayout')
                : t('roomCheckout.refundModal.subtitleNoPayout')}
            </p>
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
          <RefundRecipientCard
            recipient={
              request.refundRecipient ?? {
                studentId: '',
                studentCode: request.studentCode,
                fullName: request.studentName,
                faculty: request.faculty,
                className: request.className,
                phone: request.phone,
                email: request.email,
                accountHolder: null,
                accountNumber: null,
                bankName: null,
                bankBranch: null,
              }
            }
          />

          <section className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[150px_1fr] gap-3 p-2.5">
                <span className="text-app-muted">{label}</span>
                <span className="text-app font-medium">{value}</span>
              </div>
            ))}
          </section>

          <section className="border-app-border bg-surface-muted space-y-1.5 rounded-lg border p-3">
            <h3 className="text-app font-semibold">{t('roomCheckout.approveModal.summary')}</h3>
            {amounts.map(([label, value]) =>
              value === null ? null : (
                <div key={label} className="flex items-center justify-between gap-3">
                  <span className="text-app-muted">{label}</span>
                  <span className="text-app font-medium">{money(value)}</span>
                </div>
              ),
            )}
            <div className="border-app-border flex items-center justify-between gap-3 border-t pt-1.5">
              <span className="text-app font-semibold">
                {t('roomCheckout.approveModal.dormitoryPays')}
              </span>
              <span className="text-app text-base font-semibold">{money(payout)}</span>
            </div>
          </section>

          {needsProof && (
            <section className="border-app-border space-y-3 rounded-lg border p-3">
              <div>
                <p className="text-app mb-1.5 font-semibold">
                  {t('roomCheckout.approveModal.proofLabel')}
                  <RequiredMark />
                </p>
                <label
                  className={`border-primary text-primary flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-3 font-semibold ${proofs.length >= MAX_PROOFS ? 'pointer-events-none opacity-50' : ''}`}
                >
                  <ImagePlus size={17} />
                  {isUploading
                    ? t('common.loading', { defaultValue: 'Đang tải...' })
                    : t('roomCheckout.approveModal.upload')}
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
                  {t('roomCheckout.approveModal.uploadHint', { max: MAX_PROOFS })}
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
                        <span className="text-app min-w-0 flex-1 truncate font-medium">
                          {proof.name}
                        </span>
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
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t('roomCheckout.approveModal.refundNotePlaceholder')}
                rows={2}
                maxLength={300}
                className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
              />
              <label className="border-app-border bg-surface-muted text-app flex items-start gap-2 rounded-lg border p-3">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="accent-primary mt-0.5"
                />
                <span>
                  {t('roomCheckout.approveModal.confirmLabel', { amount: money(payout) })}
                </span>
              </label>
            </section>
          )}
        </div>

        <div className="border-app-border flex shrink-0 items-center justify-end gap-2 border-t p-4">
          {needsProof && !canSubmit && !isSubmitting && (
            <p className="text-app-muted mr-auto">{t('roomCheckout.approveModal.requiredHint')}</p>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={!canSubmit}
            onClick={() =>
              void onSubmit({
                note: note.trim() || undefined,
                refund: needsProof
                  ? { proofAttachmentIds: proofs.map((item) => item.id), note: note.trim() }
                  : undefined,
              })
            }
          >
            {needsProof
              ? t('roomCheckout.actions.refundAndApprove')
              : t('roomCheckout.actions.approve')}
          </Button>
        </div>
      </div>
    </div>
  )
}
