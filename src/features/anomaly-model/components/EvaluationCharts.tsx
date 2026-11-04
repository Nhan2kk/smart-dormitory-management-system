import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable } from '../../../common/components'
import type {
  AnomalyConfidence,
  AnomalyConfidenceMetric,
  AnomalyEvaluationCharts,
  AnomalyEvaluationMethod,
  AnomalyRocCurve,
  AnomalyScoreBin,
  AnomalyThresholdPoint,
  DataTableColumn,
} from '../../../common/types'
import { formatNumber, formatPercent, localeOf } from '../utils/format'
import { ReportSection } from './ReportSection'

const AXIS_CLASS = '[&_.recharts-cartesian-axis-tick-value]:fill-app-muted'
const METHODS: AnomalyEvaluationMethod[] = ['combined', 'ml']
/** Màu theo phương pháp: khớp đường Precision – Recall (ML + luật = màu chính). */
const METHOD_STROKE: Record<AnomalyEvaluationMethod, string> = {
  combined: 'var(--color-primary)',
  ml: 'var(--color-secondary)',
}
const MUTED_STROKE = 'var(--color-app-muted)'

function useLocale() {
  const { t, i18n } = useTranslation()
  return { t, locale: localeOf(i18n.resolvedLanguage) }
}

function ChartTooltip({ lines }: { lines: string[] }) {
  return (
    <div className="border-app-border bg-surface rounded-lg border p-3 text-[13px] shadow-lg">
      {lines.map((line, index) => (
        <p key={line} className={index === 0 ? 'text-app font-semibold' : 'text-app-muted'}>
          {line}
        </p>
      ))}
    </div>
  )
}

function RocChart({ curves }: { curves: Record<AnomalyEvaluationMethod, AnomalyRocCurve> }) {
  const { t, locale } = useLocale()
  const percent = (value: number) => formatPercent(value, locale, 0)
  if (METHODS.every((method) => curves[method].points.length === 0)) {
    return <p className="text-app-muted">{t('anomalyModel.noData')}</p>
  }
  return (
    <div className="h-64 min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="4 4" className="stroke-app-border" />
          <XAxis
            type="number"
            dataKey="fpr"
            domain={[0, 1]}
            tickFormatter={percent}
            tick={{ fontSize: 11 }}
            className={AXIS_CLASS}
          />
          <YAxis
            type="number"
            domain={[0, 1]}
            tickFormatter={percent}
            tick={{ fontSize: 11 }}
            className={AXIS_CLASS}
            width={52}
          />
          <ReferenceLine
            segment={[
              { x: 0, y: 0 },
              { x: 1, y: 1 },
            ]}
            stroke={MUTED_STROKE}
            strokeDasharray="3 3"
          />
          <Tooltip
            cursor={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as { fpr: number; tpr: number } | undefined
              if (!active || !point) return null
              return (
                <ChartTooltip
                  lines={[
                    t('anomalyModel.charts.roc.tpr', { value: formatPercent(point.tpr, locale) }),
                    t('anomalyModel.charts.roc.fpr', { value: formatPercent(point.fpr, locale) }),
                  ]}
                />
              )
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {METHODS.map((method) => (
            <Line
              key={method}
              data={curves[method].points}
              dataKey="tpr"
              name={t('anomalyModel.charts.methodAuc', {
                method: t(`anomalyModel.charts.methods.${method}`),
                value: formatNumber(curves[method].auc, locale, 3),
              })}
              stroke={METHOD_STROKE[method]}
              strokeWidth={2}
              strokeDasharray={method === 'ml' ? '6 4' : undefined}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

type HistogramRow = AnomalyScoreBin & { label: string }

/** Một cột histogram: thang log nên giá trị 0 để ``null`` (không vẽ cột). */
function ScoreHistogram({
  bins,
  threshold,
  field,
  fill,
  title,
}: {
  bins: AnomalyScoreBin[]
  threshold: number
  field: 'normal' | 'anomalous'
  fill: string
  title: string
}) {
  const { t, locale } = useLocale()
  const rows = useMemo<HistogramRow[]>(
    () => bins.map((bin) => ({ ...bin, label: formatNumber(bin.from, locale, 2) })),
    [bins, locale],
  )
  const total = bins.reduce((sum, bin) => sum + bin[field], 0)
  const above = bins.reduce((sum, bin) => sum + (bin.from >= threshold ? bin[field] : 0), 0)
  const thresholdLabel = rows.find((row) => row.from >= threshold)?.label
  const peak = Math.max(1, ...bins.map((bin) => bin[field]))
  // Thang log: vạch ở các lũy thừa của 10; đáy 0,5 để cột chỉ có 1 giờ vẫn nhìn thấy.
  const ticks = [1, 10, 100, 1000, 10000, 100000, 1000000].filter((tick) => tick <= peak * 10)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-app text-[13px] font-medium">
        {t('anomalyModel.charts.histogram.panel', {
          title,
          count: formatNumber(total, locale),
          share: formatPercent(total ? above / total : 0, locale, 2),
          threshold: formatNumber(threshold, locale, 2),
        })}
      </p>
      <div className="h-36 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows.map((row) => ({ ...row, value: row[field] || null }))}
            margin={{ top: 4, right: 16, left: -12, bottom: 0 }}
            barCategoryGap={1}
          >
            <CartesianGrid strokeDasharray="4 4" vertical={false} className="stroke-app-border" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} className={AXIS_CLASS} interval={4} />
            <YAxis
              scale="log"
              domain={[0.5, ticks[ticks.length - 1]]}
              ticks={ticks}
              allowDataOverflow
              tick={{ fontSize: 10 }}
              className={AXIS_CLASS}
              width={52}
              tickFormatter={(value: number) => formatNumber(value, locale)}
            />
            {thresholdLabel && (
              <ReferenceLine x={thresholdLabel} stroke={MUTED_STROKE} strokeDasharray="4 3" />
            )}
            <Tooltip
              cursor={{ fill: 'var(--color-app-border)', opacity: 0.4 }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as HistogramRow | undefined
                if (!active || !row) return null
                return (
                  <ChartTooltip
                    lines={[
                      t('anomalyModel.charts.histogram.range', {
                        from: formatNumber(row.from, locale, 3),
                        to: formatNumber(row.to, locale, 3),
                      }),
                      t('anomalyModel.charts.histogram.hours', {
                        value: formatNumber(row[field], locale),
                      }),
                    ]}
                  />
                )
              }}
            />
            <Bar dataKey="value" fill={fill} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function ThresholdSweepChart({
  points,
  threshold,
}: {
  points: AnomalyThresholdPoint[]
  threshold: number
}) {
  const { t, locale } = useLocale()
  const series = [
    { key: 'precision', color: 'var(--color-success)', dash: undefined },
    { key: 'recall', color: 'var(--color-secondary)', dash: undefined },
    { key: 'f1', color: 'var(--color-primary)', dash: '6 4' },
  ] as const
  return (
    <div className="h-64 min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="4 4" className="stroke-app-border" />
          <XAxis
            type="number"
            dataKey="threshold"
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            tickFormatter={(value: number) => formatNumber(value, locale, 1)}
            tick={{ fontSize: 11 }}
            className={AXIS_CLASS}
          />
          <YAxis
            type="number"
            domain={[0, 1]}
            tickFormatter={(value: number) => formatPercent(value, locale, 0)}
            tick={{ fontSize: 11 }}
            className={AXIS_CLASS}
            width={52}
          />
          <ReferenceLine
            x={threshold}
            stroke={MUTED_STROKE}
            strokeDasharray="4 3"
            label={{
              value: t('anomalyModel.charts.sweep.current', {
                value: formatNumber(threshold, locale, 2),
              }),
              position: 'insideBottomLeft',
              fontSize: 11,
              fill: 'var(--color-app)',
            }}
          />
          <Tooltip
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as AnomalyThresholdPoint | undefined
              if (!active || !point) return null
              return (
                <ChartTooltip
                  lines={[
                    t('anomalyModel.pr.threshold', {
                      value: formatNumber(point.threshold, locale, 2),
                    }),
                    `Precision ${formatPercent(point.precision, locale)}`,
                    `Recall ${formatPercent(point.recall, locale)}`,
                    `F1 ${formatPercent(point.f1, locale)}`,
                  ]}
                />
              )
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {series.map((item) => (
            <Line
              key={item.key}
              dataKey={item.key}
              name={item.key === 'f1' ? 'F1' : item.key === 'recall' ? 'Recall' : 'Precision'}
              stroke={item.color}
              strokeWidth={2}
              strokeDasharray={item.dash}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

type ConfidenceRow = { metric: AnomalyConfidenceMetric }
const CONFIDENCE_METRICS: AnomalyConfidenceMetric[] = [
  'precision',
  'recall',
  'f1',
  'prAuc',
  'rocAuc',
  'falseAlertsPerRoomDay',
]

function ConfidenceTable({ confidence }: { confidence: AnomalyConfidence }) {
  const { t, locale } = useLocale()
  const format = (metric: AnomalyConfidenceMetric, value: number) =>
    metric === 'falseAlertsPerRoomDay'
      ? formatNumber(value, locale, 4)
      : formatNumber(value, locale, 3)
  const columns: DataTableColumn<ConfidenceRow>[] = [
    {
      key: 'metric',
      header: t('anomalyModel.charts.confidence.metric'),
      minWidth: 180,
      render: (row) => t(`anomalyModel.charts.confidence.metrics.${row.metric}`),
    },
    ...METHODS.map<DataTableColumn<ConfidenceRow>>((method) => ({
      key: method,
      header: t(`anomalyModel.charts.methods.${method}`),
      align: 'right',
      render: (row) => {
        const values = confidence.methods[method]
        const interval = values.interval[row.metric]
        return (
          <span>
            <strong className="font-semibold">
              {format(row.metric, values.point[row.metric])}
            </strong>
            <span className="text-app-muted">
              {' '}
              [{format(row.metric, interval.low)} – {format(row.metric, interval.high)}]
            </span>
          </span>
        )
      },
    })),
  ]
  return (
    <DataTable
      rows={CONFIDENCE_METRICS.map((metric) => ({ metric }))}
      columns={columns}
      getRowKey={(row) => row.metric}
      pagination={false}
      columnTools={false}
    />
  )
}

/** Các biểu đồ đánh giá bổ sung: ROC, phân bố điểm, đánh đổi theo ngưỡng, khoảng tin cậy 95%. */
export function EvaluationCharts({ charts }: { charts: AnomalyEvaluationCharts }) {
  const { t, locale } = useLocale()
  const { threshold, bins } = charts.scoreHistogram
  return (
    <>
      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        <ReportSection
          title={t('anomalyModel.sections.rocCurve')}
          hint={t('anomalyModel.charts.roc.hint')}
        >
          <RocChart curves={charts.rocCurve} />
        </ReportSection>
        <ReportSection
          title={t('anomalyModel.sections.thresholdSweep')}
          hint={t('anomalyModel.charts.sweep.hint')}
        >
          <ThresholdSweepChart points={charts.thresholdSweep} threshold={threshold} />
        </ReportSection>
      </div>

      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        <ReportSection
          title={t('anomalyModel.sections.scoreHistogram')}
          hint={t('anomalyModel.charts.histogram.hint')}
        >
          <div className="flex flex-col gap-3">
            <ScoreHistogram
              bins={bins}
              threshold={threshold}
              field="normal"
              fill="var(--color-success)"
              title={t('anomalyModel.charts.histogram.normal')}
            />
            <ScoreHistogram
              bins={bins}
              threshold={threshold}
              field="anomalous"
              fill="var(--color-chart-danger)"
              title={t('anomalyModel.charts.histogram.anomalous')}
            />
          </div>
        </ReportSection>
        {charts.confidence && (
          <ReportSection
            title={t('anomalyModel.sections.confidence')}
            hint={t('anomalyModel.charts.confidence.hint', {
              level: formatPercent(charts.confidence.level, locale, 0),
              iterations: formatNumber(charts.confidence.iterations, locale),
            })}
          >
            <ConfidenceTable confidence={charts.confidence} />
          </ReportSection>
        )}
      </div>
    </>
  )
}
