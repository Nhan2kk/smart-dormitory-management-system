import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  LogPage,
  LogTab,
  RateLimitEvent,
  RedisLog,
} from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import { localizeSystemText } from '../../../common/utils/system-text'
import { logBadge } from '../utils/observability'

export function ObservabilityTable({
  tab,
  events,
  redisLogs,
  loading,
  page,
  size,
  onPageChange,
  onSizeChange,
}: {
  tab: LogTab
  events: LogPage<RateLimitEvent>
  redisLogs: LogPage<RedisLog>
  loading: boolean
  page: number
  size: number
  onPageChange: (value: number) => void
  onSizeChange: (value: number) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const pagination = {
    currentPage: page + 1,
    pageSize: size,
    totalItems: tab === 'rate-limit' ? events.totalElements : redisLogs.totalElements,
    onPageChange: (value: number) => onPageChange(value - 1),
    onPageSizeChange: onSizeChange,
    pageSizeOptions: [10, 20, 50, 100, 200, 500],
  }
  const eventColumns: DataTableColumn<RateLimitEvent>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('observability.index'),
      align: 'center',
      width: 50,
      render: (_row, index) => page * size + index + 1,
    },
    {
      key: 'time',
      header: t('observability.time'),
      minWidth: 170,
      render: (row) => (
        <>
          <span className="block">{formatDateTime(row.occurredAt, { seconds: true })}</span>
          {row.count > 1 && (
            <span className="text-app-muted block">
              {t('observability.until')} {formatDateTime(row.lastOccurredAt, { seconds: true })}
            </span>
          )}
        </>
      ),
    },
    {
      key: 'type',
      header: t('observability.event'),
      align: 'center',
      minWidth: 180,
      render: (row) => (
        <span className={`status-badge ${logBadge(row.eventType)}`}>
          {t(`observability.eventTypes.${row.eventType}`, { defaultValue: row.eventType })}
        </span>
      ),
    },
    {
      key: 'api',
      mobileSpan: 2,
      header: 'API',
      minWidth: 300,
      cellClassName: 'whitespace-normal break-all',
      render: (row) => (
        <>
          <code className="block font-semibold">
            {row.apiKey ?? t('observability.systemCheck')}
          </code>
          <span className="text-app-muted block">
            {row.httpMethod} {row.route}
          </span>
          <span className="text-app-muted block">{row.instance}</span>
        </>
      ),
    },
    {
      key: 'user',
      header: t('observability.user'),
      minWidth: 180,
      cellClassName: 'break-all whitespace-normal',
      render: (row) => <code>{row.userId ?? t('observability.system')}</code>,
    },
    {
      key: 'count',
      header: t('observability.count'),
      align: 'right',
      minWidth: 90,
      render: (row) => row.count.toLocaleString(locale),
    },
    {
      key: 'wait',
      header: t('observability.wait'),
      align: 'right',
      minWidth: 110,
      render: (row) =>
        row.retryAfterSeconds > 0
          ? t('observability.seconds', { count: row.retryAfterSeconds })
          : '—',
    },
    {
      key: 'detail',
      mobileSpan: 2,
      header: t('observability.detail'),
      minWidth: 300,
      cellClassName: 'whitespace-normal break-words',
      render: (row) => (
        <>
          <span className="block">{localizeSystemText(row.message, t)}</span>
          <code className="text-app-muted mt-1 block break-all">
            {t('observability.sampleRequest')}: {row.requestId ?? '—'}
          </code>
        </>
      ),
    },
  ]
  const redisColumns: DataTableColumn<RedisLog>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('observability.index'),
      align: 'center',
      width: 50,
      render: (_row, index) => page * size + index + 1,
    },
    {
      key: 'time',
      header: t('observability.time'),
      minWidth: 170,
      render: (row) => formatDateTime(row.occurredAt, { seconds: true }),
    },
    {
      key: 'level',
      header: t('observability.level'),
      align: 'center',
      minWidth: 120,
      render: (row) => (
        <span className={`status-badge ${logBadge(row.level)}`}>
          {t(`observability.levels.${row.level}`, { defaultValue: row.level })}
        </span>
      ),
    },
    {
      key: 'instance',
      header: t('observability.instance'),
      minWidth: 180,
      cellClassName: 'break-all whitespace-normal',
      render: (row) => (
        <>
          <span className="block font-medium">{row.instance}</span>
          <span className="text-app-muted">{row.source}</span>
        </>
      ),
    },
    {
      key: 'message',
      mobileSpan: 2,
      header: t('observability.message'),
      minWidth: 580,
      cellClassName: 'whitespace-normal',
      render: (row) => (
        <pre className="app-scrollbar max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-[13px] leading-6">
          {row.message}
        </pre>
      ),
    },
  ]
  return tab === 'rate-limit' ? (
    <DataTable<RateLimitEvent>
      tableId="observability.rate-limit"
      rows={events.content}
      columns={eventColumns}
      getRowKey={(row) => row.id}
      isLoading={loading}
      pagination={pagination}
      emptyContent={t('observability.eventsEmpty')}
      minWidth={1350}
      reportExport={false}
      rowClassName="align-top"
    />
  ) : (
    <DataTable<RedisLog>
      tableId="observability.redis"
      rows={redisLogs.content}
      columns={redisColumns}
      getRowKey={(row) => row.id}
      isLoading={loading}
      pagination={pagination}
      emptyContent={t('observability.redisEmpty')}
      minWidth={1060}
      reportExport={false}
      rowClassName="align-top"
    />
  )
}
