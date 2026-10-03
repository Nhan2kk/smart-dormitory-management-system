import { BrainCircuit, Loader2, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import type {
  AnomalyModelStatus,
  AnomalyModelSummary,
  AnomalyRetrainJob,
} from '../../../common/types'
import { anomalyModelApi } from '../api/anomaly-model.api'

const POLL_INTERVAL_MS = 3000

const SOURCE_LABELS: Record<AnomalyModelStatus['source'], { label: string; tone: string }> = {
  RETRAINED: { label: 'Đã train lại', tone: 'soft-success' },
  BUNDLED: { label: 'Bản đóng gói khi deploy', tone: 'soft-primary' },
  FALLBACK: { label: 'Lỗi model - chỉ dùng luật', tone: 'soft-danger' },
}

const STAGE_LABELS: Record<string, string> = {
  PREPARING_DATA: 'Đang chuẩn bị dữ liệu train',
  LOADING_DATA: 'Đang đọc dữ liệu telemetry',
  TRAINING: 'Đang train model',
  EVALUATING: 'Đang đánh giá và so sánh với model hiện tại',
  ACTIVATING: 'Đang áp dụng model mới',
}

const SCENARIO_LABELS: Record<string, string> = {
  NIGHT_LEAK: 'Rò nước ban đêm',
  RUNNING_TOILET: 'Bồn cầu rò',
  PIPE_BURST: 'Vỡ ống nước',
  UNREGISTERED_OCCUPANCY: 'Phòng trống có người ở',
  OVER_OCCUPANCY: 'Ở quá số người',
  OVERLOAD: 'Quá tải điện',
  VOLTAGE_DROP: 'Sụt áp',
  SENSOR_STUCK: 'Công tơ/cảm biến đứng',
}

const JOB_RESULT: Record<AnomalyRetrainJob['status'], { label: string; tone: string }> = {
  RUNNING: { label: 'Đang chạy', tone: 'soft-warning' },
  ACTIVATED: { label: 'Đã áp dụng model mới', tone: 'soft-success' },
  REJECTED: { label: 'Giữ model cũ (model mới chưa đạt)', tone: 'soft-warning' },
  FAILED: { label: 'Thất bại', tone: 'soft-danger' },
}

function formatDateTime(value: string | null) {
  return value ? new Date(value).toLocaleString('vi-VN') : '—'
}

function SummaryMetrics({ summary }: { summary: AnomalyModelSummary }) {
  return (
    <div className="mt-3 space-y-2">
      <p className="text-app-muted">
        Báo động khi phòng bình thường:{' '}
        <span className="text-app font-semibold">
          {summary.maxFalseAlertsPerRoomDay.toFixed(3)} lần/phòng/ngày
        </span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(summary.eventRecall).map(([kind, recall]) => (
          <span
            key={kind}
            className={`${recall >= 0.99 ? 'soft-success' : recall > 0 ? 'soft-warning' : 'soft-danger'} status-badge`}
          >
            {SCENARIO_LABELS[kind] ?? kind}: {Math.round(recall * 100)}%
          </span>
        ))}
      </div>
    </div>
  )
}

interface AnomalyModelCardProps {
  canRetrain: boolean
}

/** Thông tin model AI phát hiện bất thường và nút train lại (tự áp dụng nếu đạt chất lượng). */
export function AnomalyModelCard({ canRetrain }: AnomalyModelCardProps) {
  const { notify } = useAppStore()
  const [status, setStatus] = useState<AnomalyModelStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const watchedJobId = useRef<string | null>(null)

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
        notify(finishedJob.message ?? JOB_RESULT[finishedJob.status].label, tone)
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Không tải được thông tin model AI')
    }
  }, [notify])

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
      notify(
        'Đã bắt đầu train lại model AI. Model mới sẽ tự áp dụng nếu đạt chất lượng.',
        'success',
      )
      await loadStatus()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Không thể bắt đầu train lại', 'error')
    } finally {
      setStarting(false)
    }
  }

  const source = status ? SOURCE_LABELS[status.source] : null

  return (
    <section className="border-app-border bg-surface rounded-xl border p-4 text-[13px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="soft-primary grid h-10 w-10 shrink-0 place-items-center rounded-full">
            <BrainCircuit size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="text-app text-sm font-semibold">
              Model AI phát hiện bất thường điện nước
            </h2>
            {status ? (
              <p className="text-app-muted mt-0.5">
                Phiên bản <span className="text-app font-medium">{status.activeVersion}</span> ·
                train lúc {formatDateTime(status.createdAt)}{' '}
                {source && (
                  <span className={`${source.tone} status-badge ml-1`}>{source.label}</span>
                )}
              </p>
            ) : (
              <p className="text-app-muted mt-0.5">{loadError ?? 'Đang tải thông tin model...'}</p>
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
              {running ? 'Đang train lại...' : 'Train lại model'}
            </span>
          </Button>
        )}
      </div>

      {status && !status.retrainEnabled && canRetrain && (
        <p className="text-app-muted mt-3">
          Chức năng train lại chưa được bật trên AI service (thiếu cấu hình
          ANOMALY_MODEL_STORE_DIR).
        </p>
      )}

      {status?.summary && <SummaryMetrics summary={status.summary} />}

      {job && (
        <div className="border-app-border mt-3 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-app font-semibold">Lần train lại gần nhất</span>
            <span className={`${JOB_RESULT[job.status].tone} status-badge`}>
              {JOB_RESULT[job.status].label}
            </span>
            <span className="text-app-muted">
              {formatDateTime(job.startedAt)}
              {job.requestedBy ? ` · ${job.requestedBy}` : ''}
            </span>
          </div>
          {running && job.stage && (
            <p className="text-app-muted mt-1.5">{STAGE_LABELS[job.stage] ?? job.stage}...</p>
          )}
          {typeof job.data?.samples === 'number' && (
            <p className="text-app-muted mt-1.5">
              Dữ liệu train: {job.data.samples.toLocaleString('vi-VN')} giờ telemetry của{' '}
              {job.data.rooms} phòng
            </p>
          )}
          {job.data?.warning && <p className="text-app-muted mt-1.5">{job.data.warning}</p>}
          {!running && job.message && <p className="text-app mt-1.5">{job.message}</p>}
          {job.gateReasons.length > 0 && (
            <ul className="text-app-muted mt-1.5 list-disc pl-5">
              {job.gateReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
