export type LogPage<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export type RateLimitEvent = {
  id: string
  occurredAt: string
  lastOccurredAt: string
  environment: string
  instance: string
  eventType: string
  apiKey: string | null
  httpMethod: string | null
  route: string | null
  userId: string | null
  count: number
  retryAfterSeconds: number
  requestId: string | null
  message: string
}

export type RedisLog = {
  id: string
  occurredAt: string
  environment: string
  instance: string
  level: string
  source: string
  message: string
}

export type SourceStatus = {
  status: 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN' | 'DISABLED' | 'NOT_CONFIGURED'
  checkedAt: string
  message: string
}

export type ObservabilityStatus = {
  checkedAt: string
  enabled: boolean
  rateLimitEnabled: boolean
  environment: string
  instance: string
  retentionDays: number
  redis: SourceStatus
  storage: SourceStatus
  collector: SourceStatus
  indexesReady: boolean
  queuedEvents: number
  droppedEvents: number
  lastRateLimitEventAt: string | null
  lastRedisLogAt: string | null
}

export type LogSearch = {
  from: string
  to: string
  page: number
  size: number
  keyword?: string
  apiKey?: string
  userId?: string
  eventType?: string
  level?: string
  instance?: string
}

export type LogTab = 'rate-limit' | 'redis'

export type LogFilters = {
  hours: number
  keyword: string
  apiKey: string
  userId: string
  eventType: string
  level: string
  instance: string
}
