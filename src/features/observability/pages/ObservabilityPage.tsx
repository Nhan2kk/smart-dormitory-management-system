import { AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshButton } from '../../../common/components'
import type { DataTableSort, LogFilters, LogTab } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import { ObservabilityFilters } from '../components/ObservabilityFilters'
import { ObservabilityStatusCards } from '../components/ObservabilityStatusCards'
import { ObservabilityTable } from '../components/ObservabilityTable'
import { useObservability } from '../hooks/useObservability'
import { DEFAULT_LOG_FILTERS } from '../utils/observability'

export function ObservabilityPage() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<LogTab>('rate-limit')
  const [filters, setFilters] = useState<LogFilters>(DEFAULT_LOG_FILTERS)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  // Hai tab có bộ cột khác nhau nên đổi tab thì bỏ sắp xếp đang chọn.
  const [sort, setSort] = useState<DataTableSort>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const { events, redisLogs, status, loading, updatedAt, refresh } = useObservability(
    tab,
    filters,
    page,
    size,
    sort,
    autoRefresh,
  )
  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 pt-1">
        <h1 className="text-app text-[22px] font-semibold">{t('observability.title')}</h1>
        <RefreshButton onClick={refresh} loading={loading} />
      </header>
      <ObservabilityStatusCards status={status} />
      {status && (!status.enabled || !status.rateLimitEnabled || status.droppedEvents > 0) && (
        <div className="soft-warning flex shrink-0 gap-2 rounded-lg p-3" role="status">
          <AlertTriangle size={17} className="shrink-0" />
          <div>
            {!status.enabled && <p>{t('observability.disabled')}</p>}
            {!status.rateLimitEnabled && <p>{t('observability.limiterDisabled')}</p>}
            {status.droppedEvents > 0 && (
              <p>
                {t('observability.dropped', {
                  count: status.droppedEvents,
                  instance: status.instance,
                })}
              </p>
            )}
          </div>
        </div>
      )}
      <div
        className="border-app-border flex shrink-0 gap-2 border-b"
        role="tablist"
        aria-label={t('observability.sources')}
      >
        {(['rate-limit', 'redis'] as const).map((item) => (
          <button
            key={item}
            id={`log-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={tab === item}
            aria-controls={`log-panel-${item}`}
            onClick={() => {
              setTab(item)
              setSort(null)
              setFilters((current) => ({
                ...current,
                apiKey: '',
                eventType: '',
                level: '',
                instance: '',
              }))
              setPage(0)
            }}
            className={`border-b-2 px-4 py-3 font-semibold transition-colors ${tab === item ? 'border-primary text-primary' : 'text-app-muted border-transparent hover:text-app'}`}
          >
            {t(item === 'rate-limit' ? 'observability.rateLimitTab' : 'observability.redisTab')}
          </button>
        ))}
      </div>
      <ObservabilityFilters
        tab={tab}
        filters={filters}
        onApply={(value) => {
          setFilters(value)
          setPage(0)
        }}
      />
      <div
        className="text-app-muted flex shrink-0 flex-wrap items-center justify-between gap-2"
        aria-live="polite"
      >
        <label className="text-app flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(event) => setAutoRefresh(event.target.checked)}
          />
          {t('observability.autoRefresh')}
        </label>
        <span>
          {t('observability.updatedAt')}: {formatDateTime(updatedAt, { seconds: true })}
          {page > 0 && autoRefresh ? ` · ${t('observability.paused')}` : ''}
        </span>
      </div>
      <div className="text-app-muted flex shrink-0 flex-wrap justify-between gap-2">
        <span>
          {tab === 'rate-limit'
            ? t('observability.grouped')
            : `${t('observability.latestRedis')}: ${formatDateTime(status?.lastRedisLogAt, { seconds: true })}`}
        </span>
        {status && (
          <span>
            {status.environment} · {t('observability.retention', { count: status.retentionDays })}
          </span>
        )}
      </div>
      <section
        id={`log-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`log-tab-${tab}`}
        aria-busy={loading}
        className="border-app-border bg-surface flex min-h-72 flex-1 flex-col overflow-hidden rounded-xl border"
      >
        <ObservabilityTable
          tab={tab}
          events={events}
          redisLogs={redisLogs}
          loading={loading}
          page={page}
          size={size}
          onPageChange={setPage}
          onSizeChange={(value) => {
            setSize(value)
            setPage(0)
          }}
          sort={sort}
          onSortChange={(next) => {
            setSort(next)
            setPage(0)
          }}
        />
      </section>
    </div>
  )
}
