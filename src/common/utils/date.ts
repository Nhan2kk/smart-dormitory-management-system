// Định dạng ngày giờ thống nhất toàn hệ thống (không phụ thuộc ngôn ngữ đang chọn):
// ngày `dd/MM/yyyy`, ngày giờ `HH:mm dd/MM/yyyy` (giờ đứng trước ngày, cùng một dòng).
const TIME_ZONE = 'Asia/Ho_Chi_Minh'

type DateInput = string | number | Date | null | undefined

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function toParts(value: DateInput) {
  if (value === null || value === undefined || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const parts: Record<string, string> = {}
  for (const part of partsFormatter.formatToParts(date)) parts[part.type] = part.value
  return parts
}

/** `dd/MM/yyyy`; `—` khi không có giá trị. */
export function formatDate(value: DateInput) {
  const parts = toParts(value)
  return parts ? `${parts.day}/${parts.month}/${parts.year}` : '—'
}

/** `HH:mm dd/MM/yyyy` (hoặc `HH:mm:ss dd/MM/yyyy` khi `seconds`); `—` khi không có giá trị. */
export function formatDateTime(value: DateInput, options: { seconds?: boolean } = {}) {
  const parts = toParts(value)
  if (!parts) return '—'
  const time = `${parts.hour}:${parts.minute}${options.seconds ? `:${parts.second}` : ''}`
  return `${time} ${parts.day}/${parts.month}/${parts.year}`
}

/** `HH:mm` theo giờ Việt Nam. */
export function formatTime(value: DateInput) {
  const parts = toParts(value)
  return parts ? `${parts.hour}:${parts.minute}` : '—'
}

/**
 * Số ngày lịch (theo giờ Việt Nam) từ `now` đến `value`: dương = còn lại, 0 = hôm nay, âm = đã quá
 * hạn. `null` khi không có giá trị. `now` mặc định là thời điểm thật lúc gọi.
 */
export function daysUntil(value: DateInput, now: DateInput = Date.now()) {
  const target = toParts(value)
  const today = toParts(now)
  if (!target || !today) return null
  const dayNumber = (parts: Record<string, string>) =>
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86_400_000
  return dayNumber(target) - dayNumber(today)
}
