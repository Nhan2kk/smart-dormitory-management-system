import { BrainCircuit, Loader2, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import type {
  AnomalyModelStatus,
  AnomalyModelSummary,
  AnomalyRetrainJob,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { anomalyModelApi } from '../api/anomaly-model.api'

const POLL_INTERVAL_MS = 3000

const SOURCE_TONES: Record<AnomalyModelStatus['source'], string> = {
  RETRAINED: 'soft-success',
  BUNDLED: 'soft-primary',
  FALLBACK: 'soft-danger',
}

const JOB_TONES: Record<AnomalyRetrainJob['status'], string> = {
  RUNNING: 'soft-warning',
  ACTIVATED: 'soft-success',
  REJECTED: 'soft-warning',
  FAILED: 'soft-danger',
}

function SummaryMetrics({ summary }: { summary: AnomalyModelSummary }) {
  const { t } = useTranslation()
  return (
    <div className="mt-3">
      <p className="text-app-muted">
        {t('iotIncidents.model.falseAlerts')}{' '}
        <span className="text-app font-semibold">
          {t('iotIncidents.model.falseAlertsValue', {
            value: summary.maxFalseAlertsPerRoomDay.toFixed(3),
          })}
        </span>
      </p>
    </div>
  )
}

interface AnomalyModelCardProps {
  canRetrain: boolean
}

/** Thông tin model AI phát hiện bất thường và nút train lại (tự áp dụng nếu đạt chất lượng). */
export function AnomalyModelCard({ canRetrain }: AnomalyModelCardProps) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [status, setStatus] = useState<AnomalyModelStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const watchedJobId = useRef<string | null>(null)

  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const formatDateTime = (value: string | null) =>
    value ? new Date(value).toLocaleString(locale) : '—'
  const job = status?.job ?? null
  const running = job?.status === 'RUNNING'

  const loadStatus = useCallback(async () => {
    try {
      const next = await anomalyModelApi.getStatus()
      setStatus(next)
      setLoadError(null)
      const finishedJob = next.job
      if (
        finishedJob &&
        finishedJob.id === watchedJobId.current &&
        finishedJob.status !== 'RUNNING'
      ) {
        watchedJobId.current = null
        const tone =
          finishedJob.status === 'ACTIVATED'
            ? 'success'
            : finishedJob.status === 'FAILED'
              ? 'error'
              : 'warning'
        notify(
          finishedJob.message
            ? localizeSystemText(finishedJob.message, t)
            : t(`iotIncidents.model.jobStatuses.${finishedJob.status}`),
          tone,
        )
      }
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? localizeSystemText(error.message, t)
          : t('iotIncidents.model.loadFailed'),
      )
    }
  }, [notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadStatus(), 0)
    return () => window.clearTimeout(timer)
  }, [loadStatus])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => void loadStatus(), POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [running, loadStatus])

  const handleRetrain = async () => {
    setStarting(true)
    try {
      const started = await anomalyModelApi.retrain()
      watchedJobId.current = started.id
      notify(t('iotIncidents.model.retrainStarted'), 'success')
      await loadStatus()
    } catch (error) {
      notify(
        error instanceof Error
          ? localizeSystemText(error.message, t)
          : t('iotIncidents.model.retrainStartFailed'),
        'error',
      )
    } finally {
      setStarting(false)
    }
  }

  return (
    <section className="border-app-border bg-surface rounded-xl border p-4 text-[13px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="soft-primary grid h-10 w-10 shrink-0 place-items-center rounded-full">
            <BrainCircuit size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="text-app text-sm font-semibold">{t('iotIncidents.model.title')}</h2>
            {status ? (
              <p className="text-app-muted mt-0.5">
                {t('iotIncidents.model.version')}{' '}
                <span className="text-app font-medium">{status.activeVersion}</span> ·{' '}
                {t('iotIncidents.model.trainedAt', { time: formatDateTime(status.createdAt) })}{' '}
                <span className={`${SOURCE_TONES[status.source]} status-badge ml-1`}>
                  {t(`iotIncidents.model.sources.${status.source}`)}
                </span>
              </p>
            ) : (
              <p className="text-app-muted mt-0.5">
                {loadError ?? t('iotIncidents.model.loading')}
              </p>
            )}
          </div>
        </div>
        {canRetrain && status?.retrainEnabled && (
          <Button onClick={() => void handleRetrain()} disabled={running || starting}>
            <span className="flex items-center gap-2">
              {running || starting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RefreshCw size={15} />
              )}
              {t(running ? 'iotIncidents.model.retraining' : 'iotIncidents.model.retrain')}
            </span>
          </Button>
        )}
      </div>

      {status && !status.retrainEnabled && canRetrain && (
        <p className="text-app-muted mt-3">{t('iotIncidents.model.retrainDisabled')}</p>
      )}

      {status?.summary && <SummaryMetrics summary={status.summary} />}

      {job && (
        <div className="border-app-border mt-3 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-app font-semibold">{t('iotIncidents.model.lastJob')}</span>
            <span className={`${JOB_TONES[job.status]} status-badge`}>
              {t(`iotIncidents.model.jobStatuses.${job.status}`)}
            </span>
            <span className="text-app-muted">
              {formatDateTime(job.startedAt)}
              {job.requestedBy ? ` · ${job.requestedBy}` : ''}
            </span>
          </div>
          {running && job.stage && (
            <p className="text-app-muted mt-1.5">
              {t(`iotIncidents.model.stages.${job.stage}`, { defaultValue: job.stage })}...
            </p>
          )}
          {typeof job.data?.samples === 'number' && (
            <p className="text-app-muted mt-1.5">
              {t('iotIncidents.model.trainingData', {
                samples: job.data.samples.toLocaleString(locale),
                rooms: job.data.rooms,
              })}
            </p>
          )}
          {job.data?.warning && (
            <p className="text-app-muted mt-1.5">{localizeSystemText(job.data.warning, t)}</p>
          )}
          {!running && job.message && (
            <p className="text-app mt-1.5">{localizeSystemText(job.message, t)}</p>
          )}
          {job.gateReasons.length > 0 && (
            <ul className="text-app-muted mt-1.5 list-disc pl-5">
              {job.gateReasons.map((reason) => (
                <li key={reason}>{localizeSystemText(reason, t)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
