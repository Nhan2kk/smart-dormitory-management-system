export function formatDate(value: string | undefined | null, locale = 'vi') {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}
