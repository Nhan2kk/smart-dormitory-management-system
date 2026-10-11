import { AlarmClock, BellOff, Crosshair, ShieldCheck, Target } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable, StatCard, StatCardGrid } from '../../../common/components'
import type {
  AnomalyEvaluationReport,
  AnomalyGateCheck,
  AnomalyKindMetrics,
  AnomalyModelSummary,
  DataTableColumn,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { formatGateValue, formatNumber, formatPercent, localeOf } from '../utils/format'

/** Ngưỡng báo nhầm chấp nhận được (lần/phòng/ngày), khớp cổng chất lượng ở AI service. */
const MAX_FALSE_ALERTS = 0.05

type KindRow = AnomalyKindMetrics & { kind: string }

/**
 * Chỉ nhận báo cáo đúng định dạng hiện tại (``metrics.evaluate_detailed`` ở AI service).
 * Kho model / lịch sử train trên server có thể còn báo cáo do bản AI cũ tạo với cấu trúc khác;
 * khi đó chỉ hiển thị các chỉ số tóm tắt thay vì làm hỏng cả trang.
 */
function asDetailedReport(report: unknown): AnomalyEvaluationReport | null {
  if (!report || typeof report !== 'object') return null
  const candidate = report as Partial<AnomalyEvaluationReport>
  const hasCombined = (value: unknown) =>
    !!value && typeof value === 'object' && 'combined' in value && !!value.combined
  return hasCombined(candidate.overall) &&
    hasCombined(candidate.byKind) &&
    hasCombined(candidate.prCurve) &&
    !!candidate.evaluatedHours
    ? (report as AnomalyEvaluationReport)
    : null
}
type BreakdownRow = { key: string; value: number }

/** Báo nhầm (lần/phòng/ngày, ML + luật) chia theo một nhóm: số người, nguồn dữ liệu, phòng mới. */
function FalseAlertTable({
  title,
  values,
  labelOf,
}: {
  title: string
  values: Record<string, number> | undefined
  labelOf: (key: string) => string
}) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const rows: BreakdownRow[] = Object.entries(values ?? {}).map(([key, value]) => ({ key, value }))
  const columns: DataTableColumn<BreakdownRow>[] = [
    { key: 'group', header: title, render: (row) => labelOf(row.key) },
    {
      key: 'value',
      header: t('anomalyModel.units.perRoomDay'),
      align: 'right',
      render: (row) => (
        <span className={row.value > MAX_FALSE_ALERTS ? 'text-danger font-semibold' : ''}>
          {formatNumber(row.value, locale, 4)}
        </span>
      ),
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.key}
      pagination={false}
      columnTools={false}
    />
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-app-border bg-surface flex min-w-0 flex-col rounded-xl border p-4">
      <h2 className="text-app mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function GateChecksTable({ checks }: { checks: AnomalyGateCheck[] }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const columns: DataTableColumn<AnomalyGateCheck>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'criterion',
      header: t('anomalyModel.gate.criterion'),
      minWidth: 260,
      render: (check) =>
        t(`anomalyModel.gate.codes.${check.code}`, {
          kind: check.kind
            ? t(`anomalyModel.kinds.${check.kind}`, { defaultValue: check.kind })
            : '',
        }),
    },
    {
      key: 'value',
      header: t('anomalyModel.gate.value'),
      align: 'right',
      render: (check) => formatGateValue(check, check.value, locale),
    },
    {
      key: 'limit',
      header: t('anomalyModel.gate.limit'),
      align: 'right',
      render: (check) => formatGateValue(check, check.limit, locale),
    },
    {
      key: 'status',
      header: t('anomalyModel.gate.result'),
      dataColumn: 'status',
      align: 'center',
      render: (check) => (
        <span className={`${check.passed ? 'soft-success' : 'soft-danger'} status-badge`}>
          {t(check.passed ? 'anomalyModel.gate.passed' : 'anomalyModel.gate.failed')}
        </span>
      ),
    },
  ]
  return (
    <DataTable
      rows={checks}
      columns={columns}
      getRowKey={(check) => `${check.code}-${check.kind ?? ''}`}
      pagination={false}
      columnTools={false}
    />
  )
}

function KindTable({ rows }: { rows: KindRow[] }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const columns: DataTableColumn<KindRow>[] = [
    {
      key: 'index',
      header: t('anomalyModel.table.index'),
      dataColumn: 'index',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'kind',
      header: t('anomalyModel.kind.name'),
      minWidth: 220,
      render: (row) => t(`anomalyModel.kinds.${row.kind}`, { defaultValue: row.kind }),
    },
    {
      key: 'priority',
      header: t('anomalyModel.kind.severity'),
      dataColumn: 'priority',
      align: 'center',
      render: (row) => (
        <span
          className={`${row.severity === 'MILD' ? 'soft-secondary' : 'soft-primary'} status-badge`}
        >
          {t(`anomalyModel.kind.severities.${row.severity}`)}
        </span>
      ),
    },
    {
      key: 'events',
      header: t('anomalyModel.kind.events'),
      align: 'right',
      render: (row) => formatNumber(row.events, locale),
    },
    {
      key: 'recall',
      header: t('anomalyModel.kind.recall'),
      align: 'right',
      render: (row) => formatPercent(row.recall, locale),
    },
    {
      key: 'hourRecall',
      header: t('anomalyModel.kind.hourRecall'),
      align: 'right',
      render: (row) => formatPercent(row.hourRecall, locale),
    },
    {
      key: 'delay',
      header: t('anomalyModel.kind.delay'),
      align: 'right',
      render: (row) =>
        row.medianDelayHours === null
          ? '—'
          : t('anomalyModel.units.hours', { value: formatNumber(row.medianDelayHours, locale, 1) }),
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.kind}
      pagination={false}
      columnTools={false}
    />
  )
}

function ConfusionMatrix({
  confusion,
}: {
  confusion: NonNullable<AnomalyModelSummary['confusion']>
}) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const cells = [
    { key: 'tp', tone: 'soft-success', value: confusion.tp },
    { key: 'fn', tone: 'soft-warning', value: confusion.fn },
    { key: 'fp', tone: 'soft-danger', value: confusion.fp },
    { key: 'tn', tone: 'soft-primary', value: confusion.tn },
  ]
  return (
    <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-[13px]">
      <span />
      <span className="text-app-muted text-center font-medium">
        {t('anomalyModel.confusion.alert')}
      </span>
      <span className="text-app-muted text-center font-medium">
        {t('anomalyModel.confusion.noAlert')}
      </span>
      {[0, 1].map((rowIndex) => (
        <div key={rowIndex} className="contents">
          <span className="text-app-muted self-center pr-2 font-medium">
            {t(
              rowIndex === 0 ? 'anomalyModel.confusion.incident' : 'anomalyModel.confusion.normal',
            )}
          </span>
          {cells.slice(rowIndex * 2, rowIndex * 2 + 2).map((cell) => (
            <div key={cell.key} className={`${cell.tone} rounded-lg px-3 py-2.5 text-center`}>
              <strong className="block text-sm font-semibold">
                {formatNumber(cell.value, locale)}
              </strong>
              <span>{t(`anomalyModel.confusion.${cell.key}`)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function PrCurve({ report }: { report: AnomalyEvaluationReport }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const points = useMemo(
    () => [...(report.prCurve.combined ?? [])].sort((a, b) => a.recall - b.recall),
    [report],
  )
  const operating = useMemo(
    () =>
      points.reduce<(typeof points)[number] | null>(
        (best, point) =>
          !best ||
          Math.abs(point.threshold - report.threshold) < Math.abs(best.threshold - report.threshold)
            ? point
            : best,
        null,
      ),
    [points, report.threshold],
  )
  if (points.length === 0) {
    return <p className="text-app-muted">{t('anomalyModel.noData')}</p>
  }
  return (
    <div className="h-64 min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="4 4" className="stroke-app-border" />
          <XAxis
            type="number"
            dataKey="recall"
            domain={[0, 1]}
            tickFormatter={(value: number) => formatPercent(value, locale, 0)}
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
              const point = payload?.[0]?.payload as (typeof points)[number] | undefined
              if (!active || !point) return null
              return (
                <div className="border-app-border bg-surface rounded-lg border p-3 text-[13px] shadow-lg">
                  <p className="text-app font-semibold">
                    {t('anomalyModel.pr.threshold', {
                      value: formatNumber(point.threshold, locale, 2),
                    })}
                  </p>
                  <p className="text-app-muted">
                    Precision {formatPercent(point.precision, locale)}
                  </p>
                  <p className="text-app-muted">Recall {formatPercent(point.recall, locale)}</p>
                </div>
              )
            }}
          />
          <Line
            type="monotone"
            dataKey="precision"
            className="stroke-primary"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
          />
          {operating && (
            <ReferenceDot
              x={operating.recall}
              y={operating.precision}
              r={6}
              className="fill-surface stroke-primary"
              strokeWidth={3}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

interface ReliabilityReportProps {
  summary: AnomalyModelSummary
  report?: AnomalyEvaluationReport | null
  gateChecks?: AnomalyGateCheck[] | null
}

/** Báo cáo độ tin cậy của một model: chỉ số chính, cổng chất lượng, từng loại sự cố, PR, nhầm lẫn. */
export function ReliabilityReport({
  summary,
  report: rawReport,
  gateChecks,
}: ReliabilityReportProps) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const report = useMemo(() => asDetailedReport(rawReport), [rawReport])
  const overall = report?.overall.combined
  const kindRows = useMemo<KindRow[]>(
    () =>
      Object.entries(report?.byKind.combined ?? {})
        .map(([kind, values]) => ({ kind, ...values }))
        .sort((a, b) =>
          a.severity === b.severity ? a.kind.localeCompare(b.kind) : a.severity === 'MILD' ? 1 : -1,
        ),
    [report],
  )
  const falseAlertsOk = summary.falseAlertsPerRoomDay <= MAX_FALSE_ALERTS

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <StatCardGrid count={5}>
        <StatCard
          size="sm"
          tone="violet"
          icon={ShieldCheck}
          label={t('anomalyModel.metrics.f1')}
          value={formatPercent(summary.f1, locale)}
          meta={[{ label: 'PR-AUC', value: formatNumber(summary.prAuc, locale, 3) }]}
        />
        <StatCard
          size="sm"
          tone="blue"
          icon={Crosshair}
          label={t('anomalyModel.metrics.precision')}
          value={formatPercent(summary.precision, locale)}
          meta={
            overall
              ? [
                  {
                    label: t('anomalyModel.metrics.correctAlerts'),
                    value: `${formatNumber(overall.alertEpisodes - overall.falseAlertEpisodes, locale)}/${formatNumber(overall.alertEpisodes, locale)}`,
                  },
                ]
              : undefined
          }
        />
        <StatCard
          size="sm"
          tone="green"
          icon={Target}
          label={t('anomalyModel.metrics.recall')}
          value={formatPercent(summary.recall, locale)}
          meta={
            overall
              ? [
                  {
                    label: t('anomalyModel.metrics.detectedEvents'),
                    value: `${formatNumber(overall.detectedEvents, locale)}/${formatNumber(overall.events, locale)}`,
                  },
                ]
              : undefined
          }
        />
        <StatCard
          size="sm"
          tone={falseAlertsOk ? 'green' : 'red'}
          icon={BellOff}
          label={t('anomalyModel.metrics.falseAlerts')}
          value={formatNumber(summary.falseAlertsPerRoomDay, locale, 4)}
          unit={t('anomalyModel.units.perRoomDay')}
          meta={[
            {
              label: t('anomalyModel.metrics.accepted'),
              value: `≤ ${formatNumber(MAX_FALSE_ALERTS, locale, 2)}`,
            },
          ]}
        />
        <StatCard
          size="sm"
          tone="orange"
          icon={AlarmClock}
          label={t('anomalyModel.metrics.delay')}
          value={
            summary.medianDelayHours === null
              ? '—'
              : formatNumber(summary.medianDelayHours, locale, 1)
          }
          unit={t('anomalyModel.units.hour')}
          meta={[
            {
              label: t('anomalyModel.metrics.mildRecall'),
              value: formatPercent(summary.mildRecall, locale),
            },
          ]}
        />
      </StatCardGrid>

      {report?.note && (
        <p className="text-app-muted px-2 text-[13px]">{localizeSystemText(report.note, t)}</p>
      )}

      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        {gateChecks && gateChecks.length > 0 && (
          <Section title={t('anomalyModel.sections.gate')}>
            <GateChecksTable checks={gateChecks} />
          </Section>
        )}
        {summary.confusion && (
          <Section title={t('anomalyModel.sections.confusion')}>
            <ConfusionMatrix confusion={summary.confusion} />
            {report && (
              <p className="text-app-muted mt-3 text-[13px]">
                {t('anomalyModel.confusion.hint', {
                  normal: formatNumber(report.evaluatedHours.normal, locale),
                  anomalous: formatNumber(report.evaluatedHours.anomalous, locale),
                })}
              </p>
            )}
          </Section>
        )}
      </div>

      {report && (
        <div className="grid min-w-0 gap-3 xl:grid-cols-[3fr_2fr]">
          <Section title={t('anomalyModel.sections.byKind')}>
            <KindTable rows={kindRows} />
          </Section>
          <Section title={t('anomalyModel.sections.prCurve')}>
            <PrCurve report={report} />
            <p className="text-app-muted mt-2 text-[13px]">
              {t('anomalyModel.pr.hint', { threshold: formatNumber(report.threshold, locale, 2) })}
            </p>
          </Section>
        </div>
      )}

      {report && (
        <Section title={t('anomalyModel.sections.falseAlertsBreakdown')}>
          <div className="grid min-w-0 gap-3 lg:grid-cols-3">
            <FalseAlertTable
              title={t('anomalyModel.breakdown.occupancy')}
              values={report.falseAlertsByOccupancy?.combined}
              labelOf={(key) => t('anomalyModel.detail.occupantsValue', { count: Number(key) })}
            />
            <FalseAlertTable
              title={t('anomalyModel.breakdown.source')}
              values={report.falseAlertsBySource?.combined}
              labelOf={(key) => t(`anomalyModel.sources.${key}`, { defaultValue: key })}
            />
            <FalseAlertTable
              title={t('anomalyModel.breakdown.split')}
              values={report.falseAlertsBySplit?.combined}
              labelOf={(key) => t(`anomalyModel.breakdown.splits.${key}`, { defaultValue: key })}
            />
          </div>
        </Section>
      )}
    </div>
  )
}
