import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AnomalyMethodology } from '../../../common/types'
import { formatNumber, formatPercent, localeOf } from '../utils/format'

function Step({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <section className="border-app-border bg-surface flex min-w-0 flex-col gap-2 rounded-xl border p-4">
      <div className="flex items-center gap-2">
        <span className="soft-primary grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold">
          {index}
        </span>
        <h3 className="text-app text-sm font-semibold">{title}</h3>
      </div>
      <div className="text-app flex flex-col gap-2 leading-relaxed">{children}</div>
    </section>
  )
}

function KeyValueTable({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <table className="w-full border-collapse text-[13px]">
      <tbody>
        {rows.map(([label, value], index) => (
          <tr key={index} className="border-app-border border-b last:border-b-0">
            <td className="text-app-muted py-1.5 pr-3 align-top">{label}</td>
            <td className="text-app py-1.5 text-right font-medium">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const CALIBRATION_ORDER = ['p50', 'p05', 'p01', 'p001', 'min']

/** "Model hoạt động thế nào": chấm điểm, dữ liệu, train, test, chỉ số, cổng chất lượng. */
export function MethodologyPanel({ methodology }: { methodology: AnomalyMethodology }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  const { scoring, data, training, evaluation, gate } = methodology
  const pct = (value: number, digits = 0) => formatPercent(value, locale, digits)

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Step index={1} title={t('anomalyModel.how.scoring.title')}>
        <p>
          {t('anomalyModel.how.scoring.text', {
            history: scoring.historyHours,
            electricity: scoring.features.electricity.length,
            water: scoring.features.water.length,
            threshold: pct(scoring.threshold),
          })}
        </p>
        <KeyValueTable
          rows={CALIBRATION_ORDER.filter((key) => key in scoring.calibrationRisks).map((key) => [
            t(`anomalyModel.how.scoring.levels.${key}`),
            pct(scoring.calibrationRisks[key]),
          ])}
        />
        <p className="text-app-muted">
          {t('anomalyModel.how.scoring.rules', {
            margin: formatNumber(scoring.rangeMargin, locale, 2),
          })}
        </p>
      </Step>

      <Step index={2} title={t('anomalyModel.how.data.title')}>
        <p>
          {t('anomalyModel.how.data.text', {
            rooms: data.syntheticRooms,
            days: data.syntheticDays,
          })}
        </p>
        <ul className="list-disc pl-5">
          {data.sources.map((source) => (
            <li key={source}>
              <span className="font-medium">
                {t(`anomalyModel.sources.${source}`, { defaultValue: source })}
              </span>
              : {t(`anomalyModel.how.data.sources.${source}`, { defaultValue: '' })}
            </li>
          ))}
        </ul>
        <p className="text-app-muted">
          {t('anomalyModel.how.data.excluded', {
            risk: formatNumber(data.incidentRisk, locale, 1),
            padding: data.incidentPaddingHours,
          })}
        </p>
      </Step>

      <Step index={3} title={t('anomalyModel.how.training.title')}>
        <p>
          {t('anomalyModel.how.training.split', {
            train: pct(training.trainFraction),
            calibration: pct(training.calibrationFraction),
            test: pct(training.testFraction),
          })}
        </p>
        <p>
          {t('anomalyModel.how.training.search', {
            count: training.gridSize,
            top: training.topForStability,
            seeds: training.stabilitySeeds.length,
            std: formatNumber(training.maxF1Std, locale, 2),
          })}
        </p>
        <KeyValueTable
          rows={Object.entries(training.grid).map(([name, values]) => [
            <code key={name}>{name}</code>,
            values.join(' · '),
          ])}
        />
        <p>{t('anomalyModel.how.training.full', { folds: training.cvFolds })}</p>
      </Step>

      <Step index={4} title={t('anomalyModel.how.testing.title')}>
        <p>
          {t('anomalyModel.how.testing.text', {
            kinds: evaluation.kinds.length,
            events: evaluation.eventsPerKind,
            days: evaluation.scenarioDays,
            warmup: evaluation.scenarioWarmupDays,
          })}
        </p>
        <ul className="list-disc pl-5">
          {evaluation.kinds.map((kind) => (
            <li key={kind}>
              <span className="font-medium">
                {t(`anomalyModel.kinds.${kind}`, { defaultValue: kind })}
              </span>
              : {t(`anomalyModel.how.testing.kinds.${kind}`, { defaultValue: '' })}
            </li>
          ))}
        </ul>
        <p>
          {t('anomalyModel.how.testing.sets', {
            selectionSeed: evaluation.selectionSeed,
            independentSeed: evaluation.independentSeed,
            rooms: evaluation.independentRooms,
            warmup: evaluation.independentWarmupDays,
          })}
        </p>
        <p className="text-app-muted">
          {t('anomalyModel.how.testing.scoring', { hours: evaluation.postEventIgnoredHours })}
        </p>
      </Step>

      <Step index={5} title={t('anomalyModel.how.metrics.title')}>
        <KeyValueTable
          rows={(['precision', 'recall', 'f1', 'falseAlerts', 'delay', 'prAuc'] as const).map(
            (key) => [
              <span key={key} className="text-app font-medium">
                {t(`anomalyModel.how.metrics.names.${key}`)}
              </span>,
              <span key={`${key}-text`} className="text-app-muted font-normal">
                {t(`anomalyModel.how.metrics.texts.${key}`)}
              </span>,
            ],
          )}
        />
        <p className="text-app-muted">{t('anomalyModel.how.metrics.note')}</p>
      </Step>

      <Step index={6} title={t('anomalyModel.how.gate.title')}>
        <KeyValueTable
          rows={[
            [t('anomalyModel.gate.codes.FALSE_ALERTS'), `≤ ${gate.maxFalseAlertsPerRoomDay}`],
            [t('anomalyModel.gate.codes.PRECISION'), `≥ ${pct(gate.minPrecision)}`],
            [t('anomalyModel.how.gate.kindRecall'), `≥ ${pct(gate.minKindRecall)}`],
            [t('anomalyModel.gate.codes.DETECTION_DELAY'), `≤ ${gate.maxMedianDelayHours}`],
            [
              t('anomalyModel.gate.codes.NEW_ROOM_FALSE_ALERTS'),
              `≤ ${gate.maxNewRoomFalseAlertsPerRoomDay}`,
            ],
            [
              t('anomalyModel.how.gate.real', {
                days: Math.round(gate.minRealEvaluatedHours / 24),
              }),
              `≤ ${gate.maxRealFalseAlertsPerDay}`,
            ],
            [
              t('anomalyModel.how.gate.notWorse'),
              t('anomalyModel.how.gate.tolerance', {
                value: formatNumber(gate.compareTolerance, locale, 2),
              }),
            ],
          ]}
        />
        <p className="text-app-muted">{t('anomalyModel.how.gate.note')}</p>
      </Step>
    </div>
  )
}
