/** Hàm ngày thuần để kiểm thử độc lập, không lệ thuộc múi giờ của trình duyệt. */
export function parseDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T12:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null
}

export function shiftDay(value: string, days: number) {
  const date = parseDay(value)
  if (!date) return ''
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function shiftMonth(value: string, delta: number) {
  const date = parseDay(value)
  if (!date) return ''
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + delta)
  const last = new Date(date.getTime())
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  date.setUTCDate(Math.min(day, last.getUTCDate()))
  return date.toISOString().slice(0, 10)
}

export function calendarDays(month: string) {
  const first = parseDay(`${month}-01`)
  if (!first) return []
  const mondayOffset = (first.getUTCDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => shiftDay(`${month}-01`, i - mondayOffset))
}

export function dayAllowed(value: string, min?: string, max?: string) {
  return (
    Boolean(parseDay(value)) &&
    (!min || value >= min.slice(0, 10)) &&
    (!max || value <= max.slice(0, 10))
  )
}

export function orderRange(from: string, to: string) {
  return from && to && from > to ? { from: to, to: from } : { from, to }
}

/** Đếm cả hai đầu theo UTC để không lệch khi đổi giờ mùa hè. */
export function inclusiveDays(from: string, to: string) {
  const start = parseDay(from)
  const end = parseDay(to)
  return start && end ? Math.abs(Math.round((end.getTime() - start.getTime()) / 86400000)) + 1 : 0
}

/** Lần chọn thứ ba bắt đầu khoảng mới; chọn cùng ngày hai lần tạo khoảng một ngày. */
export function pickRange(draft: { from: string; to: string }, day: string) {
  return !draft.from || draft.to ? { from: day, to: '' } : orderRange(draft.from, day)
}

export function todayInVietnam() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function displayDay(value: string) {
  return parseDay(value) ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : ''
}

/** Giữ chuỗi ngày-giờ local như hợp đồng cũ, không tự đổi sang UTC khi chọn lịch. */
export function clampDateTime(value: string, min?: string, max?: string, step = 60) {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match || !parseDay(match[1]) || +match[2] > 23 || +match[3] > 59) return ''
  // Các kỳ công tơ yêu cầu tròn giờ; không để chọn phút rồi phát hành bị từ chối.
  let result = step >= 3600 ? `${match[1]}T${match[2]}:00` : value
  if (min && result < min) result = min
  if (max && result > max) result = max
  return result
}
