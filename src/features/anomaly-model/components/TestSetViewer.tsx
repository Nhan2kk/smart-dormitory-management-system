import { Loader2, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable, Dropdown } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import type {
  AnomalyTestHour,
  AnomalyTestSeriesInfo,
  AnomalyTestSeriesResult,
  AnomalyTestSets,
  DataTableColumn,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { anomalyModelApi } from '../api/anomaly-model.api'
import { formatDateTime, formatNumber, formatPercent, localeOf } from '../utils/format'

const ALL_KINDS = 'ALL'

function shortTime(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="border-app-border min-w-0 rounded-lg border px-3 py-2">
      <p className="text-app-muted">{label}</p>
      <p className={`text-[15px] font-semibold ${tone ?? 'text-app'}`}>{value}</p>
    </div>
  )
}

function RiskChart({ rows, threshold }: { rows: AnomalyTestHour[]; threshold: number }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const data = useMemo(() => rows.map((row) => ({ ...row, label: row.isAnomaly ? 1 : 0 })), [rows])
  return (
    <div className="h-64 min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="4 4" className="stroke-app-border" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(value: string) => shortTime(value, locale)}
            minTickGap={48}
            tick={{ fontSize: 11 }}
            className="[&_.recharts-cartesian-axis-tick-value]:fill-app-muted"
          />
          <YAxis
            type="number"
            domain={[0, 1]}
            tickFormatter={(value: number) => formatPercent(value, locale, 0)}
            tick={{ fontSize: 11 }}
            className="[&_.recharts-cartesian-axis-tick-value]:fill-app-muted"
            width={52}
          />
          <Tooltip
            cursor={false}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as AnomalyTestHour | undefined
              if (!active || !row) return null
              return (
                <div className="border-app-border bg-surface max-w-xs rounded-lg border p-3 text-[13px] shadow-lg">
                  <p className="text-app font-semibold">{formatDateTime(row.timestamp)}</p>
                  <p className="text-app-muted">
                    {t('anomalyModel.viewer.risk')}: {formatPercent(row.risk, locale)}
                  </p>
                  <p className={row.isAnomaly ? 'text-danger' : 'text-app-muted'}>
                    {row.isAnomaly
                      ? t(`anomalyModel.kinds.${row.anomalyType ?? ''}`, {
                          defaultValue: row.anomalyType ?? '',
                        })
                      : t('anomalyModel.viewer.normalHour')}
                  </p>
                  {row.combinedAlert && (
                    <p className="text-app font-medium">{t('anomalyModel.viewer.alerted')}</p>
                  )}
                </div>
              )
            }}
          />
          <Area
            type="stepAfter"
            dataKey="label"
            className="fill-danger stroke-none"
            fillOpacity={0.15}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="risk"
            className="stroke-primary"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          <ReferenceLine y={threshold} className="stroke-danger" strokeDasharray="6 4" />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="text-app-muted mt-1">
        {t('anomalyModel.viewer.chartHint', { threshold: formatPercent(threshold, locale, 0) })}
      </p>
    </div>
  )
}

function SeriesDetail({
  setName,
  room,
  threshold,
}: {
  setName: string
  room: string
  threshold: number
}) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const { notify } = useAppStore()
  const [result, setResult] = useState<AnomalyTestSeriesResult | null>(null)
  const [failed, setFailed] = useState(false)
  const [onlyFlagged, setOnlyFlagged] = useState(false)

  useEffect(() => {
    // Đổi phòng thì component được dựng lại (key), nên không cần đặt lại state ở đây.
    let cancelled = false
    anomalyModelApi
      .getTestSeries(setName, room)
      .then((data) => {
        if (!cancelled) setResult(data)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setFailed(true)
        notify(
          err instanceof Error ? localizeSystemText(err.message, t) : t('anomalyModel.loadFailed'),
          'error',
        )
      })
    return () => {
      cancelled = true
    }
  }, [notify, setName, room, t])

  const rows = useMemo(
    () => (result?.rows ?? []).filter((row) => !onlyFlagged || row.isAnomaly || row.combinedAlert),
    [result, onlyFlagged],
  )

  if (failed) return <p className="text-app-muted">{t('anomalyModel.noData')}</p>
  if (!result) {
    return (
      <p className="text-app-muted flex items-center gap-2">
        <Loader2 size={15} className="animate-spin" />
        {t('anomalyModel.viewer.scoring')}
      </p>
    )
  }

  const summary = result.summary
  const columns: DataTableColumn<AnomalyTestHour>[] = [
    {
      key: 'time',
      header: t('anomalyModel.viewer.time'),
      align: 'center',
      minWidth: 150,
      render: (row) => (
        <span className={row.evaluated ? '' : 'text-app-muted'}>
          {formatDateTime(row.timestamp)}
        </span>
      ),
    },
    {
      key: 'occupants',
      header: t('anomalyModel.viewer.occupants'),
      align: 'right',
      render: (row) => row.occupants,
    },
    {
      key: 'kwh',
      header: 'kWh',
      align: 'right',
      render: (row) => formatNumber(row.consumptionKwh, locale, 3),
    },
    {
      key: 'peak',
      header: t('anomalyModel.viewer.peakW'),
      align: 'right',
      render: (row) => formatNumber(row.peakPowerW, locale, 0),
    },
    {
      key: 'voltage',
      header: t('anomalyModel.viewer.minV'),
      align: 'right',
      render: (row) => formatNumber(row.minVoltageV, locale, 0),
    },
    {
      key: 'liters',
      header: t('anomalyModel.viewer.liters'),
      align: 'right',
      render: (row) => formatNumber(row.consumptionLiters, locale, 1),
    },
    {
      key: 'flow',
      header: t('anomalyModel.viewer.flow'),
      align: 'right',
      render: (row) => formatNumber(row.avgFlowRateLpm, locale, 2),
    },
    {
      key: 'label',
      header: t('anomalyModel.viewer.label'),
      minWidth: 150,
      render: (row) =>
        row.isAnomaly ? (
          <span className="soft-danger status-badge">
            {t(`anomalyModel.kinds.${row.anomalyType ?? ''}`, {
              defaultValue: row.anomalyType ?? '',
            })}
          </span>
        ) : (
          <span className="text-app-muted">{t('anomalyModel.viewer.normalHour')}</span>
        ),
    },
    {
      key: 'risk',
      header: t('anomalyModel.viewer.risk'),
      align: 'right',
      render: (row) => (
        <span className={row.risk >= threshold ? 'text-danger font-semibold' : ''}>
          {formatPercent(row.risk, locale)}
        </span>
      ),
    },
    {
      key: 'alert',
      header: t('anomalyModel.viewer.alert'),
      align: 'center',
      render: (row) =>
        row.combinedAlert ? (
          <span className={`${row.isAnomaly ? 'soft-success' : 'soft-warning'} status-badge`}>
            {t(
              row.isAnomaly ? 'anomalyModel.viewer.truePositive' : 'anomalyModel.viewer.falseAlert',
            )}
          </span>
        ) : row.isAnomaly ? (
          <span className="soft-danger status-badge">{t('anomalyModel.viewer.missed')}</span>
        ) : (
          '—'
        ),
    },
    {
      key: 'reasons',
      header: t('anomalyModel.viewer.reasons'),
      minWidth: 260,
      render: (row) => (
        <span className="text-app-muted break-words whitespace-normal">
          {row.reasons.length ? row.reasons.join(' ') : '—'}
        </span>
      ),
    },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {summary.detected !== null && (
          <Stat
            label={t('anomalyModel.viewer.detected')}
            value={t(summary.detected ? 'anomalyModel.viewer.yes' : 'anomalyModel.viewer.no', {
              hours: summary.detectedHours,
              total: summary.anomalousHours,
            })}
            tone={summary.detected ? 'text-success' : 'text-danger'}
          />
        )}
        {summary.detected && (
          <Stat
            label={t('anomalyModel.viewer.delay')}
            value={t('anomalyModel.units.hours', {
              value: formatNumber(summary.delayHours, locale, 0),
            })}
          />
        )}
        <Stat
          label={t('anomalyModel.viewer.falseAlertHours')}
          value={t('anomalyModel.viewer.falseAlertValue', {
            count: summary.falseAlertHours,
            total: formatNumber(summary.normalHours, locale),
          })}
          tone={summary.falseAlertHours ? 'text-warning' : 'text-success'}
        />
        <Stat
          label={t('anomalyModel.viewer.maxNormalRisk')}
          value={formatPercent(summary.maxNormalRisk, locale)}
        />
      </div>
      <p className="text-app-muted">
        {t('anomalyModel.viewer.scoredBy', { version: result.modelVersion })}
      </p>
      <RiskChart rows={result.rows} threshold={threshold} />
      <label className="text-app flex items-center gap-2">
        <input
          type="checkbox"
          checked={onlyFlagged}
          onChange={(event) => setOnlyFlagged(event.target.checked)}
        />
        {t('anomalyModel.viewer.onlyFlagged')}
      </label>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(row) => row.timestamp}
        columnTools={false}
        rowClassName={(row) => (row.isAnomaly ? 'bg-danger/5' : '')}
      />
    </div>
  )
}

interface TestSetViewerProps {
  testSets: AnomalyTestSets
  initialSet: string
  threshold: number
  onClose: () => void
}

/** Xem tập test: chọn tập, chọn phòng, xem từng giờ và điểm model đang chạy chấm. */
export function TestSetViewer({ testSets, initialSet, threshold, onClose }: TestSetViewerProps) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const [setName, setSetName] = useState(initialSet)
  const [kind, setKind] = useState(ALL_KINDS)
  const [room, setRoom] = useState<string | null>(null)

  const info = testSets.sets[setName]
  const kinds = Object.keys(info?.eventsByKind ?? {})
  const series = useMemo(
    () => (info?.series ?? []).filter((item) => kind === ALL_KINDS || item.anomalyType === kind),
    [info, kind],
  )

  const selectSet = (name: string) => {
    setSetName(name)
    setKind(ALL_KINDS)
    setRoom(null)
  }

  const columns: DataTableColumn<AnomalyTestSeriesInfo>[] = [
    {
      key: 'room',
      header: t('anomalyModel.viewer.room'),
      mobileRole: 'title',
      render: (row) => <span className="font-semibold">{row.room}</span>,
    },
    {
      key: 'occupants',
      header: t('anomalyModel.viewer.occupants'),
      align: 'right',
      render: (row) => row.occupants,
    },
    {
      key: 'kind',
      header:
        info?.type === 'SCENARIOS' ? t('anomalyModel.kind.name') : t('anomalyModel.viewer.hours'),
      minWidth: 140,
      render: (row) =>
        row.anomalyType
          ? t(`anomalyModel.kinds.${row.anomalyType}`, { defaultValue: row.anomalyType })
          : formatNumber(row.hours, locale),
    },
  ]

  return (
    <DetailDialog title={t('anomalyModel.viewer.title')} onClose={onClose}>
      <div className="border-app-border bg-surface flex h-[92vh] w-full max-w-7xl min-h-0 flex-col overflow-hidden rounded-xl border shadow-xl">
        <div className="border-app-border flex items-center justify-between gap-3 border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">{t('anomalyModel.viewer.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('anomalyModel.detail.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        </div>

        <div className="border-app-border flex flex-wrap gap-2 border-b px-5 py-3">
          {Object.keys(testSets.sets).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => selectSet(name)}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium ${
                name === setName
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-app-border text-app hover:bg-surface-muted'
              }`}
            >
              {t(`anomalyModel.testSets.names.${name}`, { defaultValue: name })}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 gap-4 overflow-hidden p-5 text-[13px] lg:grid-cols-[340px_1fr]">
          <div className="flex min-h-0 flex-col gap-2">
            <p className="text-app-muted">
              {t(`anomalyModel.testSets.descriptions.${setName}`, { defaultValue: '' })}
            </p>
            {kinds.length > 0 && (
              <Dropdown
                value={kind}
                onChange={(value) => {
                  setKind(value)
                  setRoom(null)
                }}
                options={[
                  { value: ALL_KINDS, label: t('anomalyModel.viewer.allKinds') },
                  ...kinds.map((value) => ({
                    value,
                    label: `${t(`anomalyModel.kinds.${value}`, { defaultValue: value })} (${info?.eventsByKind[value]})`,
                  })),
                ]}
                className="text-app"
              />
            )}
            <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto">
              <DataTable
                rows={series}
                columns={columns}
                getRowKey={(row) => row.room}
                onRowClick={(row) => setRoom(row.room)}
                isRowSelected={(row) => row.room === room}
                columnTools={false}
              />
            </div>
          </div>

          <div className="app-scrollbar min-h-0 overflow-y-auto">
            {room ? (
              <>
                <h3 className="text-app mb-2 text-sm font-semibold">
                  {t('anomalyModel.viewer.roomTitle', { room })}
                </h3>
                <SeriesDetail
                  key={`${setName}|${room}`}
                  setName={setName}
                  room={room}
                  threshold={threshold}
                />
              </>
            ) : (
              <p className="text-app-muted">{t('anomalyModel.viewer.pickRoom')}</p>
            )}
          </div>
        </div>
      </div>
    </DetailDialog>
  )
}
