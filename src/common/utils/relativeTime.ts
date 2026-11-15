type RelativeUnit = Intl.RelativeTimeFormatUnit

/**
 * Thời gian tương đối kiểu "… trước", luôn ghi bằng số (không dùng "phút này", "hôm qua"):
 * dưới 1 phút → giây, dưới 1 giờ → phút, dưới 1 ngày → giờ, dưới 30 ngày → ngày,
 * dưới 1 năm → tháng (theo lịch), còn lại → năm.
 */
export class RelativeTimeFormatter {
  private static readonly SECOND = 1_000
  private static readonly MINUTE = 60 * RelativeTimeFormatter.SECOND
  private static readonly HOUR = 60 * RelativeTimeFormatter.MINUTE
  private static readonly DAY = 24 * RelativeTimeFormatter.HOUR
  private static readonly DAYS_PER_MONTH = 30

  private readonly formatter: Intl.RelativeTimeFormat

  constructor(locale = 'vi') {
    this.formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'always' })
  }

  /** "12 giây trước", "1 phút trước", "3 giờ trước", "5 ngày trước", "2 tháng trước", "1 năm trước". */
  format(value: string | Date, now: Date = new Date()): string {
    const at = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(at.getTime())) return ''
    const [amount, unit] = RelativeTimeFormatter.measure(at, now)
    return this.formatter.format(-amount, unit)
  }

  /** Đơn vị lớn nhất mà khoảng cách đạt ít nhất 1; thời điểm ở tương lai (lệch đồng hồ) coi như vừa xong. */
  private static measure(at: Date, now: Date): [number, RelativeUnit] {
    const elapsed = Math.max(0, now.getTime() - at.getTime())
    if (elapsed < RelativeTimeFormatter.MINUTE)
      return [Math.max(1, Math.floor(elapsed / RelativeTimeFormatter.SECOND)), 'second']
    if (elapsed < RelativeTimeFormatter.HOUR)
      return [Math.floor(elapsed / RelativeTimeFormatter.MINUTE), 'minute']
    if (elapsed < RelativeTimeFormatter.DAY)
      return [Math.floor(elapsed / RelativeTimeFormatter.HOUR), 'hour']
    const days = Math.floor(elapsed / RelativeTimeFormatter.DAY)
    if (days < RelativeTimeFormatter.DAYS_PER_MONTH) return [days, 'day']
    const months = Math.max(1, RelativeTimeFormatter.calendarMonths(at, now))
    return months < 12 ? [months, 'month'] : [Math.floor(months / 12), 'year']
  }

  /** Số tháng tròn theo lịch giữa hai thời điểm (chưa tới ngày trong tháng thì chưa tính tháng đó). */
  private static calendarMonths(from: Date, to: Date): number {
    const months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())
    return to.getDate() < from.getDate() ? months - 1 : months
  }
}

/** Thời gian của thông báo / sự cố, ví dụ "5 phút trước". Giữ chữ ký cũ cho các nơi đang gọi. */
export function formatNotificationTime(value: string, locale = 'vi', now = new Date()) {
  return new RelativeTimeFormatter(locale).format(value, now)
}
