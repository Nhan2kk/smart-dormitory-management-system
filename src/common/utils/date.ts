export function formatDate(value: string | undefined | null, locale = 'vi') {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale).format(new Date(value))
}
