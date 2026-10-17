import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { Download, FileText, Image } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { RefundRecipientCard } from '../../../common/components'
import type { RoomCheckoutRequest } from '../../../common/types'

/**
 * Kết quả tiền hoàn trả phòng sau khi BQL duyệt: tiền thuê hoàn (gộp, trước cấn trừ) kèm công thức
 * "giá phòng × số tháng còn lại", phần đã cấn trừ vào nợ và phần KTX thực chi (có chứng từ).
 * Chỉ trình bày số BE trả về — không tự tính lại. Dùng chung cho trang BQL và trang sinh viên.
 */
export function CheckoutRefundSummary({
  request,
  money,
  dateTime,
  locale,
}: {
  request: RoomCheckoutRequest
  money: (value: number) => string
  dateTime: (value: string) => string
  locale: string
}) {
  const { t } = useTranslation()
  const { rentRefundAmount, debtOffsetAmount, refundPayoutAmount } = request
  if (rentRefundAmount === null) return null

  const months = (value: number) => new Intl.NumberFormat(locale).format(value)
  const hasFormula =
    request.monthlyRentPrice !== null &&
    request.remainingMonths !== null &&
    request.usedMonths !== null &&
    request.totalMonths !== null

  return (
    <div className="border-app-border rounded-lg border p-3">
      <p className="text-app-muted">{t('roomCheckout.details.rentRefundAmount')}</p>
      <p className="text-app text-lg font-semibold">{money(rentRefundAmount)}</p>
      {hasFormula && (
        <p className="text-app-muted mt-1 leading-5">
          {t('roomCheckout.details.refundFormula', {
            monthly: money(request.monthlyRentPrice!),
            remaining: months(request.remainingMonths!),
            used: months(request.usedMonths!),
            total: months(request.totalMonths!),
          })}
        </p>
      )}

      {debtOffsetAmount !== null && debtOffsetAmount > 0 && (
        <div className="border-app-border mt-2.5 flex items-center justify-between gap-3 border-t pt-2.5">
          <span className="text-app-muted">{t('roomCheckout.details.debtOffsetAmount')}</span>
          <span className="text-app font-semibold">− {money(debtOffsetAmount)}</span>
        </div>
      )}

      {refundPayoutAmount !== null && refundPayoutAmount > 0 && (
        <div className="border-app-border mt-2.5 space-y-2 border-t pt-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-app-muted">{t('roomCheckout.details.refundPayoutAmount')}</p>
              <p className="text-app truncate text-lg font-semibold">{money(refundPayoutAmount)}</p>
            </div>
            <span
              className={`${request.refundConfirmed ? 'soft-success' : 'soft-warning'} status-badge shrink-0`}
            >
              {t(
                request.refundConfirmed
                  ? 'roomCheckout.details.refundStatusConfirmed'
                  : 'roomCheckout.details.refundStatusPending',
              )}
            </span>
          </div>
          <RefundRecipientCard recipient={request.refundRecipient} />
          {request.refundConfirmedAt && (
            <p className="text-app-muted">
              {request.refundConfirmedBy
                ? t('roomCheckout.details.refundConfirmedBy', {
                    by: request.refundConfirmedBy,
                    at: dateTime(request.refundConfirmedAt),
                  })
                : `${t('roomCheckout.details.refundConfirmedAtLabel')} ${dateTime(request.refundConfirmedAt)}`}
            </p>
          )}
          {request.refundProofs.length > 0 && (
            <div className="space-y-2">
              <p className="text-app-muted">{t('roomCheckout.details.refundProofs')}</p>
              {request.refundProofs.map((proof) => (
                <FilePreviewLink
                  key={proof.id}
                  href={proof.url ?? '#'}
                  fileName={proof.name}
                  className="border-app-border interactive-muted flex min-w-0 items-center gap-2 rounded-lg border p-2"
                >
                  <span className={proof.kind === 'document' ? 'soft-danger' : 'soft-primary'}>
                    <span className="grid h-8 w-8 place-items-center rounded-lg">
                      {proof.kind === 'document' ? <FileText size={16} /> : <Image size={16} />}
                    </span>
                  </span>
                  <span className="text-app min-w-0 flex-1 truncate font-medium">{proof.name}</span>
                  <Download className="text-primary shrink-0" size={15} />
                </FilePreviewLink>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
