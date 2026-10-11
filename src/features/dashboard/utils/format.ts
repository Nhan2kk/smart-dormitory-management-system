import type { TFunction } from 'i18next'
import type { AdminDashboardGranularity } from '../../../common/types'

export const toIntlLocale = (language?: string) => (language === 'en' ? 'en-GB' : 'vi-VN')

/** Rút gọn số tiền: 1.234.000.000 → "1,2 tỷ" / "1.2 B". */
export function formatMoneyShort(value: number, locale: string, t: TFunction) {
  const units = [
    { size: 1e9, key: 'billion' },
    { size: 1e6, key: 'million' },
    { size: 1e3, key: 'thousand' },
  ] as const
  const unit = units.find((item) => Math.abs(value) >= item.size)
  if (!unit) return new Intl.NumberFormat(locale).format(value)
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    value / unit.size,
  )
  return `${amount} ${t(`dashboard.admin.moneyUnits.${unit.key}`)}`
}

export function formatMoney(value: number, locale: string, t: TFunction) {
  return `${new Intl.NumberFormat(locale).format(value)} ${t('dashboard.admin.currency')}`
}

/** Nhãn trục thời gian theo độ chia của bộ lọc. */
export function formatTrendLabel(
  timestamp: string,
  granularity: AdminDashboardGranularity,
  locale: string,
) {
  if (granularity === 'hour') return timestamp.slice(11, 16)
  const [year, month, day] = timestamp.slice(0, 10).split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (granularity === 'month') {
    return new Intl.DateTimeFormat(locale, { month: '2-digit', year: 'numeric' }).format(date)
  }
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(date)
}

/** Phần trăm thay đổi so với kỳ trước, làm tròn 1 chữ số; kỳ trước bằng 0 thì không so sánh. */
export function percentChange(current: number, previous: number) {
  if (!previous) return undefined
  return Math.round(((current - previous) / previous) * 1000) / 10
}
