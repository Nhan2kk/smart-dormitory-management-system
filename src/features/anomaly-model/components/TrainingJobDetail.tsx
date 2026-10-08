import { Loader2, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DataTable } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import type {
  AnomalyModelSummary,
  AnomalyRetrainJob,
  AnomalyTrainConfig,
  DataTableColumn,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { anomalyModelApi } from '../api/anomaly-model.api'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPercent,
  localeOf,
} from '../utils/format'
import { ReliabilityReport } from './ReliabilityReport'
import { JOB_TONES } from '../utils/job-tones'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-app-border rounded-xl border p-4">
      <h3 className="text-app mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function InfoGrid({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-app-muted">{item.label}</dt>
          <dd className="text-app font-medium break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function configText(config: AnomalyTrainConfig | null | undefined) {
  if (!config) return '—'
  return `n_estimators=${config.n_estimators}, max_samples=${config.max_samples}, max_features=${config.max_features}, band_margin=${config.band_margin}, real_weight=${config.real_weight}, seed=${config.seed}`
}

type CompareRow = { key: keyof AnomalyModelSummary; percent: boolean; digits: number }

const COMPARE_ROWS: CompareRow[] = [
  { key: 'f1', percent: true, digits: 1 },
  { key: 'precision', percent: true, digits: 1 },
  { key: 'recall', percent: true, digits: 1 },
  { key: 'prAuc', percent: false, digits: 3 },
  { key: 'falseAlertsPerRoomDay', percent: false, digits: 4 },
  { key: 'medianDelayHours', percent: false, digits: 1 },
  { key: 'mildRecall', percent: true, digits: 1 },
]

function CompareTable({ job }: { job: AnomalyRetrainJob }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const metrics = job.metrics
  if (!metrics) return null
  const format = (row: CompareRow, summary: AnomalyModelSummary | null | undefined) => {
    const value = summary?.[row.key]
    if (typeof value !== 'number') return '—'
    return row.percent
      ? formatPercent(value, locale, row.digits)
      : formatNumber(value, locale, row.digits)
  }
  const columns: DataTableColumn<CompareRow>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'metric',
      header: t('anomalyModel.detail.metric'),
      minWidth: 200,
      render: (row) => t(`anomalyModel.compare.${row.key}`),
    },
    {
      key: 'candidate',
      header: t('anomalyModel.detail.candidate', { version: job.candidateVersion ?? '—' }),
      align: 'right',
      render: (row) => format(row, metrics.candidate),
    },
    {
      key: 'current',
      header: t('anomalyModel.detail.current', { version: job.previousVersion ?? '—' }),
      align: 'right',
      render: (row) => format(row, metrics.current),
    },
  ]
  return (
    <DataTable
      rows={COMPARE_ROWS}
      columns={columns}
      getRowKey={(row) => row.key}
      pagination={false}
      columnTools={false}
    />
  )
}

function SelectionTable({ job }: { job: AnomalyRetrainJob }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const stability = job.selection?.stability ?? []
  type Row = (typeof stability)[number]
  const columns: DataTableColumn<Row>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'config',
      header: t('anomalyModel.detail.config'),
      minWidth: 320,
      render: (row) => (
        <span className="break-words whitespace-normal">{configText(row.config)}</span>
      ),
    },
    {
      key: 'f1',
      header: t('anomalyModel.detail.f1MeanStd'),
      align: 'right',
      render: (row) =>
        `${formatPercent(row.f1Mean, locale)} ± ${formatPercent(row.f1Std, locale, 2)}`,
    },
    {
      key: 'falseAlerts',
      header: t('anomalyModel.history.falseAlerts'),
      align: 'right',
      render: (row) => formatNumber(row.falseAlertsMean, locale, 4),
    },
    {
      key: 'status',
      header: t('anomalyModel.detail.stable'),
      dataColumn: 'status',
      align: 'center',
      render: (row) => (
        <span
          className={`${row.allRunsPass && row.stable ? 'soft-success' : 'soft-warning'} status-badge`}
        >
          {t(
            row.allRunsPass && row.stable
              ? 'anomalyModel.detail.stableYes'
              : 'anomalyModel.detail.stableNo',
          )}
        </span>
      ),
    },
  ]
  return (
    <DataTable
      rows={stability}
      columns={columns}
      getRowKey={(row) => configText(row.config)}
      pagination={false}
      columnTools={false}
    />
  )
}

function TopConfigsTable({ job }: { job: AnomalyRetrainJob }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const top = job.selection?.top ?? []
  type Row = (typeof top)[number]
  const columns: DataTableColumn<Row>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'config',
      header: t('anomalyModel.detail.config'),
      minWidth: 320,
      render: (row) => (
        <span className="break-words whitespace-normal">{configText(row.config)}</span>
      ),
    },
    {
      key: 'f1',
      header: 'F1',
      align: 'right',
      render: (row) => formatPercent(row.summary.f1, locale),
    },
    {
      key: 'precision',
      header: 'Precision',
      align: 'right',
      render: (row) => formatPercent(row.summary.precision, locale),
    },
    {
      key: 'recall',
      header: 'Recall',
      align: 'right',
      render: (row) => formatPercent(row.summary.recall, locale),
    },
    {
      key: 'falseAlerts',
      header: t('anomalyModel.history.falseAlerts'),
      align: 'right',
      render: (row) => formatNumber(row.summary.falseAlertsPerRoomDay, locale, 4),
    },
    {
      key: 'mild',
      header: t('anomalyModel.metrics.mildRecall'),
      align: 'right',
      render: (row) => formatPercent(row.summary.mildRecall, locale),
    },
    {
      key: 'violations',
      header: t('anomalyModel.detail.violations'),
      align: 'center',
      render: (row) => (
        <span className={`${row.violations ? 'soft-warning' : 'soft-success'} status-badge`}>
          {row.violations}
        </span>
      ),
    },
  ]
  return (
    <DataTable
      rows={top}
      columns={columns}
      getRowKey={(row) => configText(row.config)}
      pagination={false}
      columnTools={false}
    />
  )
}

function CountList({
  values,
  labelOf,
}: {
  values?: Record<string, number> | null
  labelOf: (key: string) => string
}) {
  const { i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const entries = Object.entries(values ?? {})
  if (entries.length === 0) return <>—</>
  return (
    <span className="flex flex-col">
      {entries.map(([key, value]) => (
        <span key={key}>
          {labelOf(key)}: <span className="font-semibold">{formatNumber(value, locale)}</span>
        </span>
      ))}
    </span>
  )
}

interface TrainingJobDetailProps {
  jobId: string
  onClose: () => void
}

/** Toàn bộ thông tin đã lưu của một lượt train, kèm báo cáo độ tin cậy. */
export function TrainingJobDetail({ jobId, onClose }: TrainingJobDetailProps) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const { notify } = useAppStore()
  const [job, setJob] = useState<AnomalyRetrainJob | null>(null)
  // onClose của trang cha là hàm mới mỗi lần render: giữ trong ref để không tải lại dữ liệu.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])
  useEffect(() => {
    let cancelled = false
    anomalyModelApi
      .getJob(jobId)
      .then((data) => {
        if (!cancelled) setJob(data)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        notify(
          err instanceof Error ? localizeSystemText(err.message, t) : t('anomalyModel.loadFailed'),
          'error',
        )
        onCloseRef.current()
      })
    return () => {
      cancelled = true
    }
  }, [jobId, notify, t])

  const sourceLabel = (key: string) => t(`anomalyModel.sources.${key}`, { defaultValue: key })
  const telemetry = job?.data?.telemetry

  return (
    <DetailDialog title={t('anomalyModel.detail.title')} onClose={onClose}>
      <div className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-6xl min-h-0 flex-col overflow-hidden rounded-xl border shadow-xl">
        <div className="border-app-border flex items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-app text-[18px] font-semibold">{t('anomalyModel.detail.title')}</h2>
            {job && (
              <span className={`${JOB_TONES[job.status]} status-badge`}>
                {t(`anomalyModel.jobStatuses.${job.status}`)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('anomalyModel.detail.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        </div>

        <div className="app-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5 text-[13px]">
          {!job && (
            <p className="text-app-muted flex items-center gap-2">
              <Loader2 size={15} className="animate-spin" />
              {t('anomalyModel.loading')}
            </p>
          )}

          {job && (
            <>
              <Block title={t('anomalyModel.detail.general')}>
                <InfoGrid
                  items={[
                    { label: t('anomalyModel.detail.id'), value: job.id },
                    {
                      label: t('anomalyModel.history.trigger'),
                      value: t(`anomalyModel.triggers.${job.trigger ?? 'UI_RETRAIN'}`),
                    },
                    { label: t('anomalyModel.history.requestedBy'), value: job.requestedBy ?? '—' },
                    {
                      label: t('anomalyModel.history.startedAt'),
                      value: formatDateTime(job.startedAt, locale),
                    },
                    {
                      label: t('anomalyModel.detail.finishedAt'),
                      value: formatDateTime(job.finishedAt, locale),
                    },
                    {
                      label: t('anomalyModel.history.duration'),
                      value: formatDuration(job.durationSeconds),
                    },
                    {
                      label: t('anomalyModel.detail.candidateVersion'),
                      value: job.candidateVersion ?? '—',
                    },
                    {
                      label: t('anomalyModel.detail.previousVersion'),
                      value: job.previousVersion ?? '—',
                    },
                    {
                      label: t('anomalyModel.detail.activeVersion'),
                      value: job.activeVersion ?? '—',
                    },
                    {
                      label: t('anomalyModel.detail.trainingMode'),
                      value: job.trainingMode
                        ? t(`anomalyModel.trainingModes.${job.trainingMode}`, {
                            defaultValue: job.trainingMode,
                          })
                        : '—',
                    },
                    { label: t('anomalyModel.detail.config'), value: configText(job.config) },
                    {
                      label: t('anomalyModel.detail.environment'),
                      value: job.environment?.libraries
                        ? Object.entries(job.environment.libraries)
                            .map(([name, version]) => `${name} ${version}`)
                            .join(', ')
                        : '—',
                    },
                  ]}
                />
                {job.message && (
                  <p className="text-app mt-3">{localizeSystemText(job.message, t)}</p>
                )}
              </Block>

              {job.data && (
                <Block title={t('anomalyModel.detail.data')}>
                  <InfoGrid
                    items={[
                      {
                        label: t('anomalyModel.detail.samples'),
                        value: formatNumber(job.data.samples, locale),
                      },
                      {
                        label: t('anomalyModel.detail.rooms'),
                        value: formatNumber(job.data.rooms, locale),
                      },
                      {
                        label: t('anomalyModel.detail.timeRange'),
                        value: job.data.timeRange
                          ? `${formatDateTime(job.data.timeRange.from, locale)} → ${formatDateTime(job.data.timeRange.to, locale)}`
                          : '—',
                      },
                      {
                        label: t('anomalyModel.detail.bySource'),
                        value: <CountList values={job.data.bySource} labelOf={sourceLabel} />,
                      },
                      {
                        label: t('anomalyModel.detail.telemetryScanned'),
                        value: telemetry
                          ? t('anomalyModel.detail.telemetryKept', {
                              kept: formatNumber(telemetry.kept, locale),
                              scanned: formatNumber(telemetry.scanned, locale),
                            })
                          : '—',
                      },
                      {
                        label: t('anomalyModel.detail.excluded'),
                        value: (
                          <CountList
                            values={telemetry?.excluded}
                            labelOf={(key) =>
                              t(`anomalyModel.exclusions.${key}`, { defaultValue: key })
                            }
                          />
                        ),
                      },
                      {
                        label: t('anomalyModel.detail.byOccupancy'),
                        value: (
                          <CountList
                            values={job.data.byOccupancy}
                            labelOf={(key) =>
                              t('anomalyModel.detail.occupantsValue', { count: Number(key) })
                            }
                          />
                        ),
                      },
                      {
                        label: t('anomalyModel.detail.feedback'),
                        value: job.feedback
                          ? t('anomalyModel.detail.feedbackValue', {
                              falseAlarms: job.feedback.falseAlarms,
                              trueIncidents: job.feedback.trueIncidents,
                            })
                          : '—',
                      },
                    ]}
                  />
                  {job.data.warning && (
                    <p className="text-app-muted mt-3">{localizeSystemText(job.data.warning, t)}</p>
                  )}
                </Block>
              )}

              {job.metrics && (
                <Block title={t('anomalyModel.detail.compare')}>
                  <CompareTable job={job} />
                </Block>
              )}

              {job.metrics && (
                <Block title={t('anomalyModel.detail.reliability')}>
                  <ReliabilityReport
                    summary={job.metrics.candidate}
                    report={job.evaluation?.candidate}
                    gateChecks={job.gateChecks}
                  />
                </Block>
              )}

              {job.selection && job.selection.stability.length > 0 && (
                <Block
                  title={t('anomalyModel.detail.selection', {
                    count: job.selection.configsTried,
                    seeds: job.selection.stabilitySeeds?.length ?? 0,
                  })}
                >
                  <h4 className="text-app mb-2 text-[13px] font-semibold">
                    {t('anomalyModel.detail.topConfigs')}
                  </h4>
                  <TopConfigsTable job={job} />
                  <h4 className="text-app mt-4 mb-2 text-[13px] font-semibold">
                    {t('anomalyModel.detail.stability', {
                      seeds: job.selection.stabilitySeeds?.length ?? 0,
                    })}
                  </h4>
                  <SelectionTable job={job} />
                </Block>
              )}
            </>
          )}
        </div>
      </div>
    </DetailDialog>
  )
}
