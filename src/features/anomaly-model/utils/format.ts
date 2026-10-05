import type { AnomalyGateCheck } from '../../../common/types'

/** Tỷ lệ 0–1 → "98,4%". */
export function formatPercent(value: number | null | undefined, locale: string, digits = 1) {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatNumber(value: number | null | undefined, locale: string, digits = 0) {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatDateTime(value: string | null | undefined, locale: string) {
  return value ? new Date(value).toLocaleString(locale) : '—'
}

export function formatDuration(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return '—'
  const minutes = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  return minutes > 0 ? `${minutes}m ${rest.toString().padStart(2, '0')}s` : `${rest}s`
}

/** Chỉ số dạng tỷ lệ của cổng chất lượng hiển thị theo %, còn lại là số. */
const PERCENT_GATES = new Set(['PRECISION', 'KIND_RECALL', 'F1_NOT_WORSE', 'KIND_RECALL_NOT_WORSE'])

export function formatGateValue(
  check: AnomalyGateCheck,
  value: number | null,
  locale: string,
): string {
  if (PERCENT_GATES.has(check.code)) return formatPercent(value, locale)
  if (check.code === 'DETECTION_DELAY') return formatNumber(value, locale, 1)
  return formatNumber(value, locale, 4)
}

export function localeOf(language: string | undefined) {
  return language === 'en' ? 'en-GB' : 'vi-VN'
}
