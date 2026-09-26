import { ArrowDownCircle, ArrowUpCircle, MinusCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { RoomTransferPricePreview } from '../../../features/room-transfer-requests/api/room-transfer-request.api'

/**
 * Kết quả xem trước chênh lệch giá phòng khi chuyển phòng, kèm dòng giải thích cách tính
 * (giá 2 phòng, chênh/tháng × số tháng còn lại) để sinh viên không tưởng hệ thống tính sai.
 * Số tiền luôn lấy từ BE, FE chỉ trình bày — không tự tính lại.
 * `audience` chỉ đổi câu chữ: sinh viên ("bạn") hoặc BQL ("sinh viên").
 */
export function PriceDifferencePreview({
  preview,
  money,
  audience = 'student',
}: {
  preview: RoomTransferPricePreview
  money: (value: number) => string
  audience?: 'student' | 'admin'
}) {
  const { t } = useTranslation()
  const hasExtra = preview.priceDifferenceAmount !== null && preview.priceDifferenceAmount > 0
  const hasRefund = preview.refundAmount !== null && preview.refundAmount > 0
  const tone = hasExtra
    ? 'soft-warning'
    : hasRefund
      ? 'soft-accent'
      : 'bg-surface-muted text-app-muted'
  const Icon = hasExtra ? ArrowUpCircle : hasRefund ? ArrowDownCircle : MinusCircle

  const keys =
    audience === 'admin'
      ? {
          extra: 'roomTransfer.details.pricePreviewExtra',
          refund: 'roomTransfer.details.pricePreviewRefund',
          none: 'roomTransfer.details.pricePreviewNone',
        }
      : {
          extra: 'studentRequests.form.priceEstimate.extraToPay',
          refund: 'studentRequests.form.priceEstimate.refundToStudent',
          none: 'studentRequests.form.priceEstimate.noDifference',
        }

  // BE cũ chưa trả các field giải thích → undefined, coi như null
  const currentRoomPrice = preview.currentRoomPrice ?? null
  const desiredRoomPrice = preview.desiredRoomPrice ?? null
  const monthlyDifference = preview.monthlyDifference ?? null
  const remainingMonths = preview.remainingMonths ?? null
  const total = hasExtra ? preview.priceDifferenceAmount : hasRefund ? preview.refundAmount : null

  const showBreakdown =
    monthlyDifference !== null && monthlyDifference !== 0 && remainingMonths !== null
  const periodEnded = showBreakdown && remainingMonths === 0

  return (
    <div className={`${tone} rounded-lg p-3`}>
      <div className="flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0" />
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">
            {hasExtra
              ? `${t(keys.extra)} ${money(preview.priceDifferenceAmount!)}`
              : hasRefund
                ? `${t(keys.refund)} ${money(preview.refundAmount!)}`
                : t(keys.none)}
          </p>
          {showBreakdown && currentRoomPrice !== null && desiredRoomPrice !== null && (
            <p>
              {t('studentRequests.form.priceEstimate.breakdown.rooms', {
                current: money(currentRoomPrice),
                desired: money(desiredRoomPrice),
              })}
            </p>
          )}
          {showBreakdown && !periodEnded && total !== null && (
            <p>
              {t('studentRequests.form.priceEstimate.breakdown.formula', {
                monthly: money(Math.abs(monthlyDifference)),
                months: remainingMonths,
                total: money(total),
              })}
            </p>
          )}
          {periodEnded && <p>{t('studentRequests.form.priceEstimate.breakdown.periodEnded')}</p>}
        </div>
      </div>
    </div>
  )
}
