import { Eye, RefreshCw, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { IotIncident } from '../../../common/types/iot-incident.type'
import { iotIncidentTypeLabel, localizeSystemText } from '../../../common/utils/system-text'
import { IotSeverityBadge, IotStatusBadge } from './IotIncidentBadges'

interface IotIncidentTableProps {
  incidents: IotIncident[]
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  roomCode: string
  onRoomCodeChange: (val: string) => void
  status: string
  onStatusChange: (val: string) => void
  severity: string
  onSeverityChange: (val: string) => void
  onRefresh: () => void
  onViewDetail: (incident: IotIncident) => void
  onAcknowledge: (incident: IotIncident) => void
  onResolve: (incident: IotIncident) => void
  canManage: boolean
  loading?: boolean
  liveConnected?: boolean
}

export function IotIncidentTable({
  incidents,
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  roomCode,
  onRoomCodeChange,
  status,
  onStatusChange,
  severity,
  onSeverityChange,
  onRefresh,
  onViewDetail,
  onAcknowledge,
  onResolve,
  canManage,
  loading = false,
  liveConnected = false,
}: IotIncidentTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const columns: DataTableColumn<IotIncident>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('iotIncidents.table.index'),
      render: (_row, index) => currentPage * pageSize + index + 1,
      width: 50,
      align: 'center',
    },
    {
      key: 'roomCode',
      header: t('iotIncidents.table.room'),
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-bold text-app">
            {t('iotIncidents.table.roomLabel', { room: row.roomCode })}
          </span>
          <span className="text-app-muted text-xs font-mono">{row.deviceId}</span>
        </div>
      ),
      width: 140,
    },
    {
      key: 'type',
      header: t('iotIncidents.table.type'),
      render: (row) => {
        const reasons = (row.reasons ?? []).map((reason) => localizeSystemText(reason, t))
        return (
          <div className="flex max-w-sm flex-col gap-0.5">
            <span className="text-app text-xs font-semibold">
              {iotIncidentTypeLabel(row.type, t)}
            </span>
            {reasons.length > 0 ? (
              <span className="text-app-muted truncate text-xs" title={reasons.join('; ')}>
                {reasons[0]}
                {reasons.length > 1 &&
                  ` ${t('iotIncidents.table.moreReasons', { count: reasons.length - 1 })}`}
              </span>
            ) : (
              <span className="text-app-muted text-xs italic">
                {t('iotIncidents.table.defaultReason')}
              </span>
            )}
          </div>
        )
      },
    },
    {
      key: 'severity',
      header: t('iotIncidents.table.severity'),
      render: (row) => <IotSeverityBadge severity={row.severity} />,
      width: 110,
    },
    {
      key: 'riskScore',
      header: t('iotIncidents.table.risk'),
      render: (row) => {
        const score = row.riskScore || 0
        const pct = (score * 100).toFixed(0)
        const color =
          score >= 0.75 ? 'text-rose-500' : score >= 0.5 ? 'text-amber-500' : 'text-emerald-500'
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-12 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div
                className={`h-full ${score >= 0.75 ? 'bg-rose-500' : score >= 0.5 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(100, Math.max(0, score * 100))}%` }}
              />
            </div>
            <span className={`text-xs font-bold ${color}`}>{pct}%</span>
          </div>
        )
      },
      width: 120,
    },
    {
      key: 'status',
      header: t('iotIncidents.table.status'),
      render: (row) => <IotStatusBadge status={row.status} />,
      width: 110,
    },
    {
      key: 'occurrenceCount',
      header: t('iotIncidents.table.occurrences'),
      render: (row) => (
        <span className="text-app text-xs font-semibold">
          {t('iotIncidents.table.occurrenceValue', { count: row.occurrenceCount || 1 })}
        </span>
      ),
      width: 70,
      align: 'center',
    },
    {
      key: 'lastDetectedAt',
      header: t('iotIncidents.table.time'),
      render: (row) => (
        <span className="text-app-muted text-xs">
          {row.lastDetectedAt
            ? new Date(row.lastDetectedAt).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '-'}
          <br />
          <span className="text-[10px]">
            {row.lastDetectedAt ? new Date(row.lastDetectedAt).toLocaleDateString(locale) : ''}
          </span>
        </span>
      ),
      width: 100,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('iotIncidents.table.actions'),
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onViewDetail(row)}
            title={t('iotIncidents.table.view')}
            aria-label={t('iotIncidents.table.view')}
            className="p-1.5 h-8 w-8 grid place-items-center rounded-lg border border-app-border text-app hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Eye size={15} />
          </button>

          {canManage && row.status === 'OPEN' && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onAcknowledge(row)}
              title={t('iotIncidents.table.acknowledgeTitle')}
              className="text-[11px] px-2 py-1"
            >
              {t('iotIncidents.table.acknowledge')}
            </Button>
          )}

          {canManage && row.status !== 'RESOLVED' && (
            <Button
              type="button"
              variant="primary"
              onClick={() => onResolve(row)}
              title={t('iotIncidents.table.resolveTitle')}
              className="text-[11px] px-2 py-1"
            >
              {t('iotIncidents.table.resolve')}
            </Button>
          )}
        </div>
      ),
      width: 210,
      align: 'right',
    },
  ]

  return (
    <div className="border-app-border bg-surface flex flex-col gap-4 rounded-xl border p-4 shadow-sm">
      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Room Code Search */}
          <div className="relative w-44">
            <Search
              size={14}
              className="text-app-muted absolute left-2.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              value={roomCode}
              onChange={(e) => onRoomCodeChange(e.target.value)}
              placeholder={t('iotIncidents.table.searchRoom')}
              className="border-app-border bg-surface text-app w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Status Dropdown */}
          <Dropdown
            value={status}
            onChange={(val) => onStatusChange(String(val))}
            options={[
              { label: t('iotIncidents.table.allStatuses'), value: 'all' },
              ...(['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const).map((value) => ({
                label: t(`iotIncidents.statuses.${value}`),
                value,
              })),
            ]}
            className="w-40 text-xs"
          />

          {/* Severity Dropdown */}
          <Dropdown
            value={severity}
            onChange={(val) => onSeverityChange(String(val))}
            options={[
              { label: t('iotIncidents.table.allSeverities'), value: 'all' },
              ...(['DANGER', 'WARNING', 'INFO'] as const).map((value) => ({
                label: t(`iotIncidents.severities.${value}`),
                value,
              })),
            ]}
            className="w-40 text-xs"
          />
        </div>

        {/* Live Status and Refresh */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                liveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'
              }`}
            />
            <span
              className={
                liveConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-app-muted'
              }
            >
              {t(
                liveConnected
                  ? 'iotIncidents.table.liveConnected'
                  : 'iotIncidents.table.liveDisconnected',
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1 text-xs rounded-lg border border-app-border bg-surface px-3 py-1.5 font-semibold text-app hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            {t('iotIncidents.table.refresh')}
          </button>
        </div>
      </div>

      {/* Incident DataTable */}
      <DataTable
        tableId="iot-incidents.list"
        rows={incidents}
        columns={columns}
        getRowKey={(inc) => inc.id}
        minWidth={980}
        isLoading={loading}
        emptyContent={t('iotIncidents.table.empty')}
        pagination={{
          currentPage: currentPage + 1,
          pageSize,
          totalItems,
          onPageChange: (p) => onPageChange(p - 1),
          onPageSizeChange,
        }}
      />
    </div>
  )
}
