import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type {
  ApiError,
  DataTableSort,
  LogPage,
  ObservabilityStatus,
  RateLimitEvent,
  RedisLog,
  LogFilters,
  LogTab,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { localizeSystemText } from '../../../common/utils/system-text'
import { observabilityApi } from '../api/observability.api'
import { logSearch, nextLogPollDelay, shouldPollLogs } from '../utils/observability'

const emptyPage = <T>(): LogPage<T> => ({
  content: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
})

export function useObservability(
  tab: LogTab,
  filters: LogFilters,
  page: number,
  size: number,
  sort: DataTableSort,
  autoRefresh: boolean,
) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const errorNotified = useRef(false)
  const [events, setEvents] = useState<LogPage<RateLimitEvent>>(emptyPage)
  const [redisLogs, setRedisLogs] = useState<LogPage<RedisLog>>(emptyPage)
  const [status, setStatus] = useState<ObservabilityStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let disposed = false
    let inFlight = false
    let failures = 0
    let loaded = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let controller: AbortController | undefined

    const load = async () => {
      if (disposed || inFlight || document.hidden) return
      inFlight = true
      controller = new AbortController()
      setLoading(true)
      const query = { ...logSearch(filters, page, size), ...sortQuery(sort) }
      const results = await Promise.allSettled([
        tab === 'rate-limit'
          ? observabilityApi.events(query, controller.signal)
          : observabilityApi.redisLogs(query, controller.signal),
        observabilityApi.status(controller.signal),
      ])
      if (disposed || controller.signal.aborted) {
        inFlight = false
        return
      }
      const [dataResult, statusResult] = results
      if (statusResult.status === 'fulfilled') setStatus(statusResult.value)
      let retryAfterSeconds = 0
      if (dataResult.status === 'fulfilled') {
        if (tab === 'rate-limit') setEvents(dataResult.value as LogPage<RateLimitEvent>)
        else setRedisLogs(dataResult.value as LogPage<RedisLog>)
        setUpdatedAt(new Date().toISOString())
      } else {
        const failure = dataResult.reason as ApiError
        retryAfterSeconds = failure.retryAfterSeconds ?? 0
      }
      if (dataResult.status === 'rejected' || statusResult.status === 'rejected') {
        failures++
        if (!errorNotified.current) {
          const failure = dataResult.status === 'rejected' ? (dataResult.reason as ApiError) : null
          const message =
            failure && !(failure instanceof TypeError) && failure.message
              ? localizeSystemText(failure.message, t)
              : t(
                  dataResult.status === 'rejected'
                    ? 'observability.loadFailed'
                    : 'observability.statusFailed',
                )
          notify(message, 'error')
          errorNotified.current = true
        }
      } else {
        failures = 0
        errorNotified.current = false
      }
      loaded = true
      inFlight = false
      setLoading(false)
      if (shouldPollLogs(autoRefresh, !document.hidden, page)) {
        timer = setTimeout(() => void load(), nextLogPollDelay(failures, retryAfterSeconds))
      }
    }

    const visibilityChanged = () => {
      clearTimeout(timer)
      if (!document.hidden && (!loaded || shouldPollLogs(autoRefresh, true, page))) void load()
    }
    document.addEventListener('visibilitychange', visibilityChanged)
    void load()
    return () => {
      disposed = true
      clearTimeout(timer)
      controller?.abort()
      document.removeEventListener('visibilitychange', visibilityChanged)
    }
  }, [tab, filters, page, size, sort, autoRefresh, revision, notify, t])

  return {
    events,
    redisLogs,
    status,
    loading,
    updatedAt,
    refresh: () => setRevision((value) => value + 1),
  }
}
