import {
  BrainCircuit,
  ChevronDown,
  FlaskConical,
  Loader2,
  RefreshCw,
  UserCheck,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import {
  Button,
  PageSkeleton,
  SkeletonPageHeader,
  SkeletonPanel,
  SkeletonTablePanel,
  RefreshButton,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type {
  AnomalyMethodology,
  AnomalyModelEvaluation,
  AnomalyModelStatus,
  AnomalyRealAccuracy,
  AnomalyRetrainJob,
  AnomalyTestSets,
  AnomalyVerdictSummary,
} from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { localizeSystemText } from '../../../common/utils/system-text'
import { anomalyModelApi } from '../api/anomaly-model.api'
import { EvaluationProvenance } from '../components/EvaluationProvenance'
import { MethodologyPanel } from '../components/MethodologyPanel'
import { ReliabilityReport } from '../components/ReliabilityReport'
import { TestSetsPanel } from '../components/TestSetsPanel'
import { TestSetViewer } from '../components/TestSetViewer'
import { TrainingHistoryTable } from '../components/TrainingHistoryTable'
import { TrainingJobDetail } from '../components/TrainingJobDetail'
import { formatDateTime, formatNumber, formatPercent, localeOf } from '../utils/format'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

const POLL_INTERVAL_MS = 3000
const DEFAULT_THRESHOLD = 0.7

const SOURCE_TONES: Record<AnomalyModelStatus['source'], string> = {
  RETRAINED: 'soft-success',
  BUNDLED: 'soft-primary',
  FALLBACK: 'soft-danger',
}

function Card({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="border-app-border bg-surface flex min-w-0 flex-col rounded-xl border p-4 text-[13px]">
      <div className="mb-3 flex items-center gap-2">
        <span className="soft-primary grid h-8 w-8 shrink-0 place-items-center rounded-full">
          {icon}
        </span>
        <h2 className="text-app text-sm font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 justify-between gap-3 py-1">
      <span className="text-app-muted shrink-0">{label}</span>
      <span className="text-app min-w-0 text-right font-medium break-words">{children}</span>
    </div>
  )
}

function VerdictRow({ label, summary }: { label: string; summary: AnomalyVerdictSummary }) {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.resolvedLanguage)
  return (
    <Row label={label}>
      {summary.precision === null ? '—' : formatPercent(summary.precision, locale)}
      <span className="text-app-muted font-normal">
        {' '}
        ·{' '}
        {t('anomalyModel.real.counts', {
          trueIncidents: summary.trueIncidents,
          falseAlarms: summary.falseAlarms,
        })}
      </span>
    </Row>
  )
}

/** Trang Dev: model AI phát hiện bất thường, độ tin cậy, lịch sử train và nút train lại. */
export function AnomalyModelPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canRetrain = hasPermission(user, PERMISSIONS.ANOMALY_MODEL_RETRAIN)
  const locale = localeOf(i18n.resolvedLanguage)

  const [status, setStatus] = useState<AnomalyModelStatus | null>(null)
  const [evaluation, setEvaluation] = useState<AnomalyModelEvaluation | null>(null)
  const [realAccuracy, setRealAccuracy] = useState<AnomalyRealAccuracy | null>(null)
  const [jobs, setJobs] = useState<AnomalyRetrainJob[]>([])
  const [loading, setLoading] = useState(true)
  // Hỏi trạng thái mỗi 3 giây: chỉ báo lỗi lần đầu của một chuỗi lỗi liên tiếp.
  const pollFailing = useRef(false)
  const [starting, setStarting] = useState(false)
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [testSets, setTestSets] = useState<AnomalyTestSets | null>(null)
  const [methodology, setMethodology] = useState<AnomalyMethodology | null>(null)
  const [viewerSet, setViewerSet] = useState<string | null>(null)
  const [showHow, setShowHow] = useState(false)
  const watchedJobId = useRef<string | null>(null)
  // Lượt đánh giá lại đang theo dõi (theo startedAt): xong thì báo và tải lại báo cáo.
  const watchedEvaluation = useRef<string | null>(null)
  const [startingEvaluation, setStartingEvaluation] = useState(false)

  const job = status?.job ?? null
  const running = job?.status === 'RUNNING'
  const evaluationJob = status?.evaluationJob ?? null
  const evaluating = evaluationJob?.status === 'RUNNING'

  const errorText = useCallback(
    (error: unknown) =>
      error instanceof Error ? localizeSystemText(error.message, t) : t('anomalyModel.loadFailed'),
    [t],
  )

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [nextStatus, nextJobs, nextEvaluation, nextReal, nextTestSets, nextMethodology] =
        await Promise.all([
          anomalyModelApi.getStatus(),
          anomalyModelApi.listJobs(),
          // Model dự phòng hoặc bản cũ có thể chưa có báo cáo: không chặn cả trang.
          anomalyModelApi.getEvaluation().catch(() => null),
          anomalyModelApi.getRealAccuracy().catch(() => null),
          anomalyModelApi.getTestSets().catch(() => null),
          anomalyModelApi.getMethodology().catch(() => null),
        ])
      setStatus(nextStatus)
      // Service vừa khởi động có thể đang tự đánh giá lại model: theo dõi để tải lại khi xong.
      if (nextStatus.evaluationJob?.status === 'RUNNING') {
        watchedEvaluation.current = nextStatus.evaluationJob.startedAt
      }
      setJobs(nextJobs)
      setEvaluation(nextEvaluation)
      setRealAccuracy(nextReal)
      setTestSets(nextTestSets)
      setMethodology(nextMethodology)
    } catch (error) {
      notify(errorText(error), 'error')
    } finally {
      setLoading(false)
    }
  }, [errorText, notify])

  const pollStatus = useCallback(async () => {
    try {
      const next = await anomalyModelApi.getStatus()
      setStatus(next)
      pollFailing.current = false
      const evaluated = next.evaluationJob
      if (evaluated?.status === 'RUNNING') {
        watchedEvaluation.current = evaluated.startedAt
      } else if (evaluated && evaluated.startedAt === watchedEvaluation.current) {
        watchedEvaluation.current = null
        notify(
          evaluated.status === 'SUCCEEDED'
            ? t('anomalyModel.provenance.done')
            : t('anomalyModel.provenance.failed', { message: evaluated.message ?? '—' }),
          evaluated.status === 'SUCCEEDED' ? 'success' : 'error',
        )
        void loadAll()
      }
      const finished = next.job
      if (finished && finished.id === watchedJobId.current && finished.status !== 'RUNNING') {
        watchedJobId.current = null
        const tone =
          finished.status === 'ACTIVATED'
            ? 'success'
            : finished.status === 'FAILED'
              ? 'error'
              : 'warning'
        notify(
          finished.message
            ? localizeSystemText(finished.message, t)
            : t(`anomalyModel.jobStatuses.${finished.status}`),
          tone,
        )
        void loadAll()
      }
    } catch (error) {
      if (!pollFailing.current) notify(errorText(error), 'error')
      pollFailing.current = true
    }
  }, [errorText, loadAll, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAll(), 0)
    return () => window.clearTimeout(timer)
  }, [loadAll])

  useEffect(() => {
    if (!running && !evaluating) return
    const timer = window.setInterval(() => void pollStatus(), POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [running, evaluating, pollStatus])

  const handleRetrain = async () => {
    setStarting(true)
    try {
      const started = await anomalyModelApi.retrain()
      watchedJobId.current = started.id
      notify(t('anomalyModel.retrainStarted'), 'success')
      await pollStatus()
    } catch (error) {
      notify(errorText(error), 'error')
    } finally {
      setStarting(false)
    }
  }

  const handleRefreshEvaluation = async () => {
    setStartingEvaluation(true)
    try {
      const started = await anomalyModelApi.refreshEvaluation()
      watchedEvaluation.current = started.startedAt
      notify(t('anomalyModel.provenance.started'), 'success')
      await pollStatus()
    } catch (error) {
      notify(errorText(error), 'error')
    } finally {
      setStartingEvaluation(false)
    }
  }

  // Cổng chất lượng của model đang chạy lấy từ lượt train đã tạo ra nó.
  const activeJob = useMemo(
    () =>
      jobs.find(
        (item) =>
          item.candidateVersion === status?.activeVersion &&
          (item.status === 'ACTIVATED' || item.status === 'DRY_RUN'),
      ) ?? null,
    [jobs, status?.activeVersion],
  )
  // Báo cáo lệch model đang chạy thì không hiện số liệu nào (AI cũng không trả summary).
  const evaluationMismatch = evaluation?.modelCheck === 'MISMATCH'
  const summary = evaluationMismatch ? null : (evaluation?.summary ?? status?.summary ?? null)
  const threshold =
    methodology?.scoring.threshold ?? evaluation?.report?.threshold ?? DEFAULT_THRESHOLD
  const firstTestSet = testSets ? (Object.keys(testSets.sets)[0] ?? null) : null
  const sources = status?.dataset?.samples_by_source

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
        <SkeletonPageHeader
          title={t('anomalyModel.title')}
          actions={['w-32', 'w-28', 'w-32']}
          className="h-14"
        />
        <div className="grid shrink-0 gap-3 lg:grid-cols-2">
          <SkeletonPanel lines={5} />
          <SkeletonPanel lines={4} />
        </div>
        <SkeletonPanel lines={4} className="shrink-0" />
        <SkeletonTablePanel columns={7} rows={5} className="min-h-[420px] shrink-0" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('anomalyModel.title')}</h1>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {firstTestSet && (
            <Button
              variant="secondary"
              onClick={() => setViewerSet(firstTestSet)}
              className="flex items-center justify-center gap-2"
            >
              <FlaskConical size={15} />
              {t('anomalyModel.testSets.openViewer')}
            </Button>
          )}
          {canRetrain && status?.retrainEnabled && (
            <Button
              onClick={() => void handleRetrain()}
              disabled={running || starting}
              className="flex items-center justify-center gap-2"
            >
              {running || starting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RefreshCw size={15} />
              )}
              {t(running ? 'anomalyModel.retraining' : 'anomalyModel.retrain')}
            </Button>
          )}
          <RefreshButton onClick={() => void loadAll()} loading={loading} />
        </div>
      </header>

      {running && job && (
        <div className="soft-warning flex items-center gap-2 rounded-lg px-3 py-2">
          <Loader2 size={15} className="animate-spin" />
          {t(`anomalyModel.stages.${job.stage ?? 'PREPARING_DATA'}`, {
            defaultValue: job.stage ?? '',
          })}
          ... · {formatDateTime(job.startedAt)}
          {job.requestedBy ? ` · ${job.requestedBy}` : ''}
        </div>
      )}

      <div className="grid shrink-0 gap-3 lg:grid-cols-2">
        <Card title={t('anomalyModel.active.title')} icon={<BrainCircuit size={16} />}>
          {status ? (
            <>
              <Row label={t('anomalyModel.active.version')}>
                {status.activeVersion}{' '}
                <span className={`${SOURCE_TONES[status.source]} status-badge ml-1`}>
                  {t(`anomalyModel.modelSources.${status.source}`)}
                </span>
              </Row>
              <Row label={t('anomalyModel.active.trainedAt')}>
                {formatDateTime(status.createdAt)}
              </Row>
              <Row label={t('anomalyModel.detail.trainingMode')}>
                {status.trainingMode
                  ? t(`anomalyModel.trainingModes.${status.trainingMode}`, {
                      defaultValue: status.trainingMode,
                    })
                  : '—'}
              </Row>
              <Row label={t('anomalyModel.detail.bySource')}>
                {sources
                  ? Object.entries(sources)
                      .map(
                        ([key, value]) =>
                          `${t(`anomalyModel.sources.${key}`, { defaultValue: key })} ${formatNumber(value, locale)}`,
                      )
                      .join(' · ')
                  : '—'}
              </Row>
              {status.trainConfig && (
                <Row label={t('anomalyModel.detail.config')}>
                  n_estimators={status.trainConfig.n_estimators}, max_samples=
                  {status.trainConfig.max_samples}, real_weight={status.trainConfig.real_weight}
                </Row>
              )}
              {!status.retrainEnabled && canRetrain && (
                <p className="text-app-muted mt-2">{t('anomalyModel.retrainDisabled')}</p>
              )}
            </>
          ) : (
            <p className="text-app-muted">{loading ? t('anomalyModel.loading') : '—'}</p>
          )}
        </Card>

        <Card title={t('anomalyModel.real.title')} icon={<UserCheck size={16} />}>
          {realAccuracy ? (
            <>
              <VerdictRow
                label={t('anomalyModel.real.last7Days')}
                summary={realAccuracy.last7Days}
              />
              <VerdictRow
                label={t('anomalyModel.real.last30Days')}
                summary={realAccuracy.last30Days}
              />
              <VerdictRow label={t('anomalyModel.real.allTime')} summary={realAccuracy.allTime} />
              <p className="text-app-muted mt-2">
                {realAccuracy.allTime.enoughData
                  ? t('anomalyModel.real.hint')
                  : t('anomalyModel.real.notEnough', { count: realAccuracy.minimumVerdicts })}
              </p>
            </>
          ) : (
            <p className="text-app-muted">
              {loading ? t('anomalyModel.loading') : t('anomalyModel.noData')}
            </p>
          )}
        </Card>
      </div>

      {status?.verified && (
        <section className="flex shrink-0 flex-col gap-3">
          <h2 className="text-app px-2 text-sm font-semibold">
            {t('anomalyModel.sections.reliability')}
          </h2>
          <EvaluationProvenance
            evaluation={evaluation}
            activeVersion={status.activeVersion}
            evaluationJob={evaluationJob}
            canRefresh={canRetrain && !running}
            starting={startingEvaluation}
            onRefresh={() => void handleRefreshEvaluation()}
          />
        </section>
      )}

      {summary && (
        <section className="flex shrink-0 flex-col gap-3">
          <ReliabilityReport
            summary={summary}
            report={evaluation?.report ?? undefined}
            gateChecks={activeJob?.gateChecks}
          />
        </section>
      )}

      <section className="flex shrink-0 flex-col gap-3">
        <h2 className="text-app px-2 text-sm font-semibold">
          {t('anomalyModel.sections.testSets')}
        </h2>
        <TestSetsPanel
          testSets={testSets}
          isLoading={loading}
          onOpen={(name) => setViewerSet(name)}
        />
      </section>

      {methodology && (
        <section className="flex shrink-0 flex-col gap-3">
          <Button
            variant="secondary"
            onClick={() => setShowHow((value) => !value)}
            aria-expanded={showHow}
            className="flex items-center gap-2 self-start"
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${showHow ? '' : '-rotate-90'}`}
            />
            {t('anomalyModel.sections.howItWorks')}
          </Button>
          {showHow && <MethodologyPanel methodology={methodology} />}
        </section>
      )}

      <section className="border-app-border bg-surface flex min-h-[420px] shrink-0 flex-col overflow-hidden rounded-xl border">
        <h2 className="text-app border-app-border border-b px-4 py-3 text-sm font-semibold">
          {t('anomalyModel.sections.history')}
        </h2>
        <TrainingHistoryTable
          jobs={jobs}
          isLoading={loading}
          activeVersion={status?.activeVersion ?? null}
          onView={(item) => setSelectedJobId(item.id)}
        />
      </section>

      {viewerSet && testSets && (
        <TestSetViewer
          testSets={testSets}
          initialSet={viewerSet}
          threshold={threshold}
          onClose={() => setViewerSet(null)}
        />
      )}

      {selectedJobId && (
        <TrainingJobDetail jobId={selectedJobId} onClose={() => setSelectedJobId(null)} />
      )}
    </div>
  )
}
