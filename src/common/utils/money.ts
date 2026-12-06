import i18n from '../../app/i18n'

/** Số tiền VNĐ dạng nhập liệu: chỉ giữ chữ số, nhóm hàng nghìn bằng dấu chấm (vd 1500000 → "1.500.000"). */
export function formatMoneyInput(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return ''
  const digits = String(Math.max(0, Math.trunc(value)))
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Chuỗi người dùng gõ → số tiền (bỏ mọi ký tự không phải chữ số); rỗng → null. */
export function parseMoneyInput(text: string): number | null {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (!digits) return null
  return Number(digits)
}

/** Vị trí con trỏ sau khi định dạng lại: đứng sau đúng số chữ số đã có bên trái con trỏ trước đó. */
export function caretAfterFormat(formatted: string, digitsBeforeCaret: number): number {
  if (digitsBeforeCaret <= 0) return 0
  let seen = 0
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted[index])) {
      seen += 1
      if (seen === digitsBeforeCaret) return index + 1
    }
  }
  return formatted.length
}

/** Số tiền trong ô bảng: chỉ có số, nhóm hàng nghìn (đơn vị "đ" nằm ở tiêu đề cột, xem moneyHeader). */
export function formatAmount(
  value: number | null | undefined,
  language: string = i18n.resolvedLanguage ?? 'vi',
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat(language.startsWith('en') ? 'en-US' : 'vi-VN', {
    maximumFractionDigits: 0,
  }).format(value)
}

/** Tiêu đề cột tiền kèm đơn vị: "Số tiền" → "Số tiền (đ)"; đã có đơn vị thì giữ nguyên. */
export function moneyHeader(label: string): string {
  return /\((đ|₫|vnd|vnđ)\)\s*$/i.test(label) ? label : `${label} (đ)`
}
