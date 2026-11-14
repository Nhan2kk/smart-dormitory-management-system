import { Loader2, RefreshCw, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import type { AnomalyModelEvaluation, AnomalyReevaluationJob } from '../../../common/types'
import { formatDateTime } from '../utils/format'

const SHA_PREVIEW = 12

interface EvaluationProvenanceProps {
  /** null khi model đang chạy chưa có báo cáo nào. */
  evaluation: AnomalyModelEvaluation | null
  activeVersion: string | null
  evaluationJob: AnomalyReevaluationJob | null
  /** Có quyền chạy đánh giá lại (cùng quyền train lại). */
  canRefresh: boolean
  starting: boolean
  onRefresh: () => void
}

function Banner({
  tone,
  icon,
  children,
  action,
}: {
  tone: string
  icon: ReactNode
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div
      className={`${tone} flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px]`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div className="flex min-w-0 flex-1 flex-wrap gap-x-2 gap-y-1">{children}</div>
      </div>
      {action}
    </div>
  )
}

/**
 * Cho biết số liệu và biểu đồ bên dưới được tính trên model nào (AI so phiên bản + sha256 file
 * model ghi trong báo cáo với model đang chạy), kèm nút đánh giá lại model đang chạy (không train).
 */
export function EvaluationProvenance({
  evaluation,
  activeVersion,
  evaluationJob,
  canRefresh,
  starting,
  onRefresh,
}: EvaluationProvenanceProps) {
  const { t } = useTranslation()
  const running = evaluationJob?.status === 'RUNNING'

  if (running) {
    return (
      <Banner tone="soft-primary" icon={<Loader2 size={16} className="animate-spin" />}>
        <span>
          {t('anomalyModel.provenance.running', {
            version: evaluationJob.modelVersion,
            time: formatDateTime(evaluationJob.startedAt),
          })}
        </span>
      </Banner>
    )
  }

  const refreshButton = canRefresh ? (
    <Button
      variant="secondary"
      onClick={onRefresh}
      disabled={starting}
      className="flex items-center justify-center gap-2 py-1.5 text-[13px]"
    >
      {starting ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
      {t('anomalyModel.provenance.refresh')}
    </Button>
  ) : undefined
  const hint = canRefresh
    ? t('anomalyModel.provenance.refreshHint')
    : t('anomalyModel.provenance.askAdmin')
  const failed =
    evaluationJob?.status === 'FAILED' ? (
      <span className="w-full">
        {t('anomalyModel.provenance.failed', { message: evaluationJob.message ?? '—' })}
      </span>
    ) : null

  if (!evaluation) {
    return (
      <Banner tone="soft-warning" icon={<ShieldQuestion size={16} />} action={refreshButton}>
        <span>
          {t('anomalyModel.provenance.missing', { version: activeVersion ?? '—' })} {hint}
        </span>
        {failed}
      </Banner>
    )
  }

  const stamped = evaluation.evaluatedModel

  if (evaluation.modelCheck === 'MISMATCH') {
    return (
      <Banner tone="soft-danger" icon={<ShieldAlert size={16} />} action={refreshButton}>
        <span>
          {stamped?.modelVersion === evaluation.modelVersion
            ? t('anomalyModel.provenance.mismatchFiles', { version: evaluation.modelVersion })
            : t('anomalyModel.provenance.mismatch', {
                evaluated: stamped?.modelVersion ?? '—',
                active: evaluation.modelVersion,
              })}{' '}
          {hint}
        </span>
        {failed}
      </Banner>
    )
  }

  // AI bản cũ không trả modelCheck: không xác minh được nên coi như chưa có dấu vân tay.
  if (evaluation.modelCheck !== 'MATCH') {
    return (
      <Banner tone="soft-warning" icon={<ShieldQuestion size={16} />} action={refreshButton}>
        <span>
          {t('anomalyModel.provenance.unstamped')} {hint}
        </span>
        {failed}
      </Banner>
    )
  }

  const hashes = stamped ? Object.entries(stamped.artifacts) : []
  const hasCharts = !!evaluation.report?.charts
  return (
    <Banner
      tone={hasCharts ? 'soft-success' : 'soft-warning'}
      icon={hasCharts ? <ShieldCheck size={16} /> : <ShieldQuestion size={16} />}
      action={refreshButton}
    >
      <span>
        {t('anomalyModel.provenance.match', {
          version: evaluation.modelVersion,
          time: evaluation.evaluatedAt ? formatDateTime(evaluation.evaluatedAt) : '—',
        })}
        {!hasCharts && ` ${t('anomalyModel.provenance.noCharts')} ${hint}`}
      </span>
      {hashes.map(([name, sha]) => (
        <code key={name} className="text-app-muted text-[12px]" title={sha}>
          {name}: {sha.slice(0, SHA_PREVIEW)}…
        </code>
      ))}
      {failed}
    </Banner>
  )
}
