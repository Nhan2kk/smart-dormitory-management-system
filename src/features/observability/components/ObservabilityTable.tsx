import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  DataTableSort,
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
  sort,
  onSortChange,
}: {
  tab: LogTab
  events: LogPage<RateLimitEvent>
  redisLogs: LogPage<RedisLog>
  loading: boolean
  page: number
  size: number
  onPageChange: (value: number) => void
  onSizeChange: (value: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}) {
  const { t } = useTranslation()
  const pagination = {
    currentPage: page + 1,
    pageSize: size,
    totalItems: tab === 'rate-limit' ? events.totalElements : redisLogs.totalElements,
    onPageChange: (value: number) => onPageChange(value - 1),
    onPageSizeChange: onSizeChange,
    pageSizeOptions: [10, 20, 50, 100, 200, 500],
  }
  const sorting = {
    sorting: { enabled: true, mode: 'server' as const, value: sort, onChange: onSortChange },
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
      sortKey: 'time',
      header: t('observability.time'),
      align: 'center',
      minWidth: 170,
      render: (row) => formatDateTime(row.occurredAt, { seconds: true }),
    },
    {
      key: 'type',
      sortKey: 'type',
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
      sortKey: 'api',
      mobileSpan: 2,
      header: 'API',
      minWidth: 260,
      cellClassName: 'whitespace-normal break-all',
      render: (row) => (
        <>
          <code className="block font-semibold">
            {row.apiKey ?? t('observability.systemCheck')}
          </code>
          {row.httpMethod && <span className="text-app-muted block">{row.httpMethod}</span>}
          <span className="text-app-muted block">{row.instance}</span>
        </>
      ),
    },
    {
      key: 'detail',
      sortKey: 'detail',
      mobileSpan: 2,
      header: t('observability.detail'),
      minWidth: 320,
      cellClassName: 'whitespace-normal break-words',
      render: (row) => localizeSystemText(row.message, t),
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
      sortKey: 'time',
      header: t('observability.time'),
      align: 'center',
      minWidth: 170,
      render: (row) => formatDateTime(row.occurredAt, { seconds: true }),
    },
    {
      key: 'level',
      sortKey: 'level',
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
      sortKey: 'instance',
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
      sortKey: 'message',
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
      minWidth={1000}
      reportExport={false}
      features={sorting}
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
      features={sorting}
      rowClassName="align-top"
    />
  )
}
