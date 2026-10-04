import { CheckCircle2, Eye, Hand, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  createActionsColumn,
  DataTable,
  SearchSelect,
  SearchToolbar,
} from '../../../common/components'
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
          <span className="text-app-muted text-[13px] font-mono">{row.deviceId}</span>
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
            <span className="text-app text-[13px] font-semibold">
              {iotIncidentTypeLabel(row.type, t)}
            </span>
            {reasons.length > 0 ? (
              <span className="text-app-muted truncate text-[13px]" title={reasons.join('; ')}>
                {reasons[0]}
                {reasons.length > 1 &&
                  ` ${t('iotIncidents.table.moreReasons', { count: reasons.length - 1 })}`}
              </span>
            ) : (
              <span className="text-app-muted text-[13px] italic">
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
        const color = score >= 0.75 ? 'text-danger' : score >= 0.5 ? 'text-warning' : 'text-success'
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-12 rounded-full bg-surface-muted overflow-hidden">
              <div
                className={`h-full ${score >= 0.75 ? 'bg-danger' : score >= 0.5 ? 'bg-warning' : 'bg-success'}`}
                style={{ width: `${Math.min(100, Math.max(0, score * 100))}%` }}
              />
            </div>
            <span className={`text-[13px] font-bold ${color}`}>{pct}%</span>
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
        <span className="text-app text-[13px] font-semibold">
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
        <span className="text-app-muted text-[13px]">
          {row.lastDetectedAt
            ? new Date(row.lastDetectedAt).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '-'}
          <br />
          <span className="text-[13px]">
            {row.lastDetectedAt ? new Date(row.lastDetectedAt).toLocaleDateString(locale) : ''}
          </span>
        </span>
      ),
      width: 100,
    },
    createActionsColumn<IotIncident>({
      header: t('iotIncidents.table.actions'),
      getActions: (row) => [
        {
          key: 'view',
          label: t('iotIncidents.table.view'),
          icon: Eye,
          onClick: () => onViewDetail(row),
        },
        {
          key: 'acknowledge',
          label: t('iotIncidents.table.acknowledgeTitle'),
          icon: Hand,
          hidden: !canManage || row.status !== 'OPEN',
          onClick: () => onAcknowledge(row),
        },
        {
          key: 'resolve',
          label: t('iotIncidents.table.resolveTitle'),
          icon: CheckCircle2,
          hidden: !canManage || row.status === 'RESOLVED',
          onClick: () => onResolve(row),
        },
      ],
    }),
  ]

  return (
    <div className="border-app-border bg-surface flex flex-col gap-4 rounded-xl border p-4 shadow-sm">
      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <SearchToolbar<{ status: string; severity: string }>
          keyword={roomCode}
          onSearch={onRoomCodeChange}
          placeholder={t('iotIncidents.table.searchRoom')}
          filters={{ status, severity }}
          defaultFilters={{ status: 'all', severity: 'all' }}
          onApply={(next) => {
            onStatusChange(next.status)
            onSeverityChange(next.severity)
          }}
          activeChips={[
            ...(status !== 'all'
              ? [{ key: 'status' as const, label: t(`iotIncidents.statuses.${status}`) }]
              : []),
            ...(severity !== 'all'
              ? [{ key: 'severity' as const, label: t(`iotIncidents.severities.${severity}`) }]
              : []),
          ]}
          renderFields={(draft, setField) => (
            <>
              <SearchSelect
                label={t('searchToolbar.fields.status')}
                value={draft.status}
                onChange={(value) => setField('status', value)}
                options={[
                  { label: t('iotIncidents.table.allStatuses'), value: 'all' },
                  ...(['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const).map((value) => ({
                    label: t(`iotIncidents.statuses.${value}`),
                    value,
                  })),
                ]}
              />
              <SearchSelect
                label={t('searchToolbar.fields.severity')}
                value={draft.severity}
                onChange={(value) => setField('severity', value)}
                options={[
                  { label: t('iotIncidents.table.allSeverities'), value: 'all' },
                  ...(['DANGER', 'WARNING', 'INFO'] as const).map((value) => ({
                    label: t(`iotIncidents.severities.${value}`),
                    value,
                  })),
                ]}
              />
            </>
          )}
        />

        {/* Live Status and Refresh */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[13px] font-medium">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                liveConnected ? 'bg-success animate-pulse' : 'bg-app-muted'
              }`}
            />
            <span className={liveConnected ? 'text-success' : 'text-app-muted'}>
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
            className="flex items-center gap-1 text-[13px] rounded-lg border border-app-border bg-surface px-3 py-1.5 font-semibold text-app hover:bg-surface-muted disabled:opacity-50"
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
