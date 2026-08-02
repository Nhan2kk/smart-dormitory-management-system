function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

export function formatNotificationTime(value: string, locale = 'vi', now = new Date()) {
  const sentAt = new Date(value)
  if (!isSameDay(sentAt, now))
    return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(
      sentAt,
    )
  const minutes = Math.max(0, Math.floor((now.getTime() - sentAt.getTime()) / 60_000))
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  return minutes < 60
    ? formatter.format(-minutes, 'minute')
    : formatter.format(-Math.floor(minutes / 60), 'hour')
}
