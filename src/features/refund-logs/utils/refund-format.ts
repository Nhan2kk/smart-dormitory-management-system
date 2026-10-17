import type { RefundLogItem } from '../api/refund-log.api'

/** Ngày giờ theo giờ Việt Nam: "10:15 17/10/2026". */
export function formatRefundTime(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** Tiền: "2.200.000 ₫"; null hiển thị "—". */
export function formatRefundMoney(value: number | null | undefined, locale: string) {
  return value === null || value === undefined
    ? '—'
    : new Intl.NumberFormat(locale).format(value) + ' ₫'
}

/** Các khoản được hoàn của một lần hoàn tiền, dạng "Tiền cọc: 1.000.000 ₫". */
export function refundParts(
  item: RefundLogItem,
  t: (key: string) => string,
  money: (value: number | null) => string,
) {
  const parts: { label: string; value: string; deduct?: boolean }[] = []
  if (item.depositAmount)
    parts.push({ label: t('refundLogs.parts.deposit'), value: money(item.depositAmount) })
  if (item.rentAmount)
    parts.push({ label: t('refundLogs.parts.rent'), value: money(item.rentAmount) })
  if (item.priceDifferenceAmount)
    parts.push({
      label: t('refundLogs.parts.priceDifference'),
      value: money(item.priceDifferenceAmount),
    })
  if (item.debtOffsetAmount)
    parts.push({
      label: t('refundLogs.parts.debtOffset'),
      value: '− ' + money(item.debtOffsetAmount),
      deduct: true,
    })
  return parts
}
