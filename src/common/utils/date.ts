export function formatDate(value: string, locale = 'vi') {
  return new Intl.DateTimeFormat(locale).format(new Date(value))
}
