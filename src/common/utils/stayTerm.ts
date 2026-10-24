/**
 * Quy tắc 15 ngày của kỳ lưu trú cố định (giống StayPeriodCalculator phía server): tháng tròn tính 1, phần lẻ
 * 1–15 ngày tính 0,5 tháng, từ 16 ngày tính 1 tháng; ngày kết thúc tính là ngày ở. Ngày dạng "yyyy-MM-dd".
 */
type Ymd = { y: number; m: number; d: number }

const parse = (value: string): Ymd | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return match ? { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) } : null
}

const toUtc = ({ y, m, d }: Ymd) => Date.UTC(y, m - 1, d)
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

const plusMonths = ({ y, m, d }: Ymd, months: number): Ymd => {
  const total = y * 12 + (m - 1) + months
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  return { y: year, m: month, d: Math.min(d, daysInMonth(year, month)) }
}

const plusDays = (value: Ymd, days: number): Ymd => {
  const date = new Date(toUtc(value) + days * 86_400_000)
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() }
}

/** Số tháng nguyên và số ngày lẻ từ start đến HẾT ngày end. */
export function monthParts(start: string, end: string) {
  const a = parse(start)
  const b = parse(end)
  if (!a || !b || toUtc(b) < toUtc(a)) return null
  const endExclusive = plusDays(b, 1)
  let full = (endExclusive.y - a.y) * 12 + (endExclusive.m - a.m)
  if (endExclusive.d < a.d) full -= 1
  const pivot = plusMonths(a, full)
  const days = Math.round((toUtc(endExclusive) - toUtc(pivot)) / 86_400_000)
  return { full, days }
}

/** Tính(A, B) theo quy tắc 15 ngày; null nếu ngày không hợp lệ hoặc B trước A. */
export function monthsInclusive(start: string, end: string): number | null {
  const parts = monthParts(start, end)
  if (!parts) return null
  return parts.full + (parts.days === 0 ? 0 : parts.days <= 15 ? 0.5 : 1)
}

/** "4,5" (vi) / "4.5" (en). */
export function formatMonths(value: number | null | undefined, locale = 'vi-VN') {
  if (value === null || value === undefined) return '—'
  return value.toLocaleString(locale, { maximumFractionDigits: 1 })
}

/** "yyyy-MM-dd" → "dd/MM/yyyy". */
export function formatYmd(value?: string | null) {
  const parsed = value ? parse(value) : null
  if (!parsed) return '—'
  return `${String(parsed.d).padStart(2, '0')}/${String(parsed.m).padStart(2, '0')}/${parsed.y}`
}

/** Cộng/trừ ngày cho "yyyy-MM-dd". */
export function addDaysYmd(value: string, days: number) {
  const parsed = parse(value)
  if (!parsed) return ''
  const next = plusDays(parsed, days)
  return `${next.y}-${String(next.m).padStart(2, '0')}-${String(next.d).padStart(2, '0')}`
}

/** Hôm nay theo giờ Việt Nam, "yyyy-MM-dd". */
export function todayVn() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
}
