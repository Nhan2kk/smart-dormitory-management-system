import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AnomalyModelEvaluation } from '../../../common/types'
import { formatDateTime } from '../utils/format'

const SHA_PREVIEW = 12

/**
 * Cho biết số liệu và biểu đồ bên dưới được tính trên model nào: AI service so phiên bản + sha256
 * file model ghi trong báo cáo với model đang chạy.
 */
export function EvaluationProvenance({ evaluation }: { evaluation: AnomalyModelEvaluation }) {
  const { t } = useTranslation()
  const stamped = evaluation.evaluatedModel
  const hashes = stamped ? Object.entries(stamped.artifacts) : []

  if (evaluation.modelCheck === 'MISMATCH') {
    return (
      <div className="soft-danger flex items-start gap-2 rounded-lg px-3 py-2 text-[13px]">
        <ShieldAlert size={16} className="mt-0.5 shrink-0" />
        <span>
          {stamped?.modelVersion === evaluation.modelVersion
            ? t('anomalyModel.provenance.mismatchFiles', { version: evaluation.modelVersion })
            : t('anomalyModel.provenance.mismatch', {
                evaluated: stamped?.modelVersion ?? '—',
                active: evaluation.modelVersion,
              })}
        </span>
      </div>
    )
  }

  // AI bản cũ không trả modelCheck: không xác minh được nên coi như chưa có dấu vân tay.
  if (evaluation.modelCheck !== 'MATCH') {
    return (
      <div className="soft-warning flex items-start gap-2 rounded-lg px-3 py-2 text-[13px]">
        <ShieldQuestion size={16} className="mt-0.5 shrink-0" />
        <span>{t('anomalyModel.provenance.unstamped')}</span>
      </div>
    )
  }

  return (
    <div className="soft-success flex flex-wrap items-start gap-x-2 gap-y-1 rounded-lg px-3 py-2 text-[13px]">
      <ShieldCheck size={16} className="mt-0.5 shrink-0" />
      <span>
        {t('anomalyModel.provenance.match', {
          version: evaluation.modelVersion,
          time: evaluation.evaluatedAt ? formatDateTime(evaluation.evaluatedAt) : '—',
        })}
      </span>
      {hashes.map(([name, sha]) => (
        <code key={name} className="text-app-muted text-[12px]" title={sha}>
          {name}: {sha.slice(0, SHA_PREVIEW)}…
        </code>
      ))}
    </div>
  )
}
