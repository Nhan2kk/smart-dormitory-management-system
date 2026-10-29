import type { LogFilters } from '../../../common/types'

export const DEFAULT_LOG_FILTERS: LogFilters = {
  hours: 24,
  keyword: '',
  apiKey: '',
  userId: '',
  eventType: '',
  level: '',
  instance: '',
}

export function logSearch(filters: LogFilters, page: number, size: number, now = Date.now()) {
  return {
    from: new Date(now - filters.hours * 3_600_000).toISOString(),
    to: new Date(now).toISOString(),
    page,
    size,
    keyword: filters.keyword.trim() || undefined,
    apiKey: filters.apiKey.trim() || undefined,
    userId: filters.userId.trim() || undefined,
    eventType: filters.eventType || undefined,
    level: filters.level || undefined,
    instance: filters.instance.trim() || undefined,
  }
}

export function nextLogPollDelay(failures: number, retryAfterSeconds = 0) {
  return Math.max(Math.min(60_000, 10_000 * 2 ** Math.min(failures, 3)), retryAfterSeconds * 1000)
}

export function shouldPollLogs(autoRefresh: boolean, visible: boolean, page: number) {
  return autoRefresh && visible && page === 0
}

export const EVENT_TYPES = ['BLOCKED', 'REDIS_UNAVAILABLE', 'REDIS_RECOVERED'] as const
export const LOG_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'UNKNOWN'] as const

export function logBadge(value: string) {
  if (['UP', 'INFO', 'REDIS_RECOVERED'].includes(value)) return 'soft-success'
  if (['DOWN', 'ERROR', 'REDIS_UNAVAILABLE'].includes(value)) return 'soft-danger'
  if (['DEGRADED', 'WARN', 'BLOCKED'].includes(value)) return 'soft-warning'
  return 'bg-surface-muted text-app-muted'
}
