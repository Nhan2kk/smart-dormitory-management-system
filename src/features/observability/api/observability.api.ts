import { httpClient } from '../../../common/services/axios'
import type {
  LogPage,
  LogSearch,
  ObservabilityStatus,
  RateLimitEvent,
  RedisLog,
} from '../../../common/types'

const BASE = '/management/observability'
const post = <T>(path: string, body: unknown, signal: AbortSignal) =>
  httpClient<T>(`${BASE}${path}`, { method: 'POST', body: JSON.stringify(body), signal })

export const observabilityApi = {
  events: (query: LogSearch, signal: AbortSignal) =>
    post<LogPage<RateLimitEvent>>('/rate-limit-events/search', query, signal),
  redisLogs: (query: LogSearch, signal: AbortSignal) =>
    post<LogPage<RedisLog>>('/redis-logs/search', query, signal),
  status: (signal: AbortSignal) => post<ObservabilityStatus>('/status', {}, signal),
}
