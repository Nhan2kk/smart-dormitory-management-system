import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import type { IotIncident, IotIncidentVerdict } from '../../../common/types/iot-incident.type'
import { iotIncidentTypeLabel, localizeSystemText } from '../../../common/utils/system-text'
import { IotSeverityBadge, IotStatusBadge } from './IotIncidentBadges'

const VERDICTS: IotIncidentVerdict[] = ['TRUE_INCIDENT', 'FALSE_ALARM', 'UNKNOWN']

const VERDICT_TONES: Record<IotIncidentVerdict, string> = {
  TRUE_INCIDENT: 'soft-danger',
  FALSE_ALARM: 'soft-success',
  UNKNOWN: 'soft-secondary',
}

interface IotIncidentDetailModalProps {
  isOpen: boolean
  incident: IotIncident | null
  onClose: () => void
  onAcknowledge: (id: string) => Promise<void>
  onResolve: (id: string, note: string, verdict: IotIncidentVerdict) => Promise<void>
  canManage: boolean
  loading?: boolean
}

export function IotIncidentDetailModal({
  isOpen,
  incident,
  onClose,
  onAcknowledge,
  onResolve,
  canManage,
  loading = false,
}: IotIncidentDetailModalProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const [resolutionNote, setResolutionNote] = useState('')
  const [verdict, setVerdict] = useState<IotIncidentVerdict | ''>('')
  const [isResolving, setIsResolving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  if (!isOpen || !incident) return null

  const handleAck = async () => {
    setActionLoading(true)
    try {
      await onAcknowledge(incident.id)
    } finally {
      setActionLoading(false)
    }
  }

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolutionNote.trim() || !verdict) return
    setActionLoading(true)
    try {
      await onResolve(incident.id, resolutionNote.trim(), verdict)
      setIsResolving(false)
      setResolutionNote('')
      setVerdict('')
    } finally {
      setActionLoading(false)
    }
  }

  const formatTime = (value?: string) =>
    value ? new Date(value).toLocaleString(locale) : t('iotIncidents.detail.notAvailable')
  const percent = (value?: number) =>
    value !== undefined && value !== null
      ? `${(value * 100).toFixed(1)}%`
      : t('iotIncidents.detail.notAvailable')
  const reasons = (incident.reasons ?? []).map((reason) => localizeSystemText(reason, t))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="border-app-border bg-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border shadow-2xl">
        {/* Header */}
        <div className="border-app-border flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-app text-[18px] font-bold">
                  {t('iotIncidents.table.roomLabel', { room: incident.roomCode })}
                </span>
                <span className="text-app-muted text-sm font-medium">({incident.deviceId})</span>
              </div>
              <span className="text-app-muted text-[13px]">
                {t('iotIncidents.detail.type', { type: iotIncidentTypeLabel(incident.type, t) })}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('iotIncidents.detail.close')}
            className="text-app-muted hover:text-app grid h-8 w-8 place-items-center rounded-lg hover:bg-surface-muted"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-5 overflow-y-auto px-6 py-5 text-sm">
          {/* Status & Severity Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted p-3.5 border border-app-border">
            <div className="flex items-center gap-2">
              <span className="text-app-muted text-[13px]">{t('iotIncidents.detail.status')}</span>
              <IotStatusBadge status={incident.status} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-app-muted text-[13px]">
                {t('iotIncidents.detail.severity')}
              </span>
              <IotSeverityBadge severity={incident.severity} />
            </div>
          </div>

          {/* Risk Model Scores (Hybrid Formula Max) */}
          <div className="rounded-xl border border-app-border p-4 bg-surface">
            <div className="flex items-center justify-between mb-3">
              <span className="text-app font-semibold text-[13px] tracking-wider uppercase">
                {t('iotIncidents.detail.riskTitle')}
              </span>
              <span className="text-app font-bold text-sm">
                {((incident.riskScore || 0) * 100).toFixed(1)}%
              </span>
            </div>
            {/* Progress Bar */}
            <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden mb-3">
              <div
                className={`h-full transition-all duration-500 ${
                  (incident.riskScore || 0) >= 0.75
                    ? 'bg-danger'
                    : (incident.riskScore || 0) >= 0.5
                      ? 'bg-warning'
                      : 'bg-success'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, (incident.riskScore || 0) * 100))}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[13px]">
              <div className="rounded-lg bg-surface-muted p-2 border border-app-border">
                <div className="text-app-muted text-[13px]">
                  {t('iotIncidents.detail.ruleRisk')}
                </div>
                <div className="text-app font-bold mt-0.5">{percent(incident.ruleRisk)}</div>
              </div>
              <div className="rounded-lg bg-surface-muted p-2 border border-app-border">
                <div className="text-app-muted text-[13px]">
                  {t('iotIncidents.detail.mlElectric')}
                </div>
                <div className="text-app font-bold mt-0.5">{percent(incident.mlElectricRisk)}</div>
              </div>
              <div className="rounded-lg bg-surface-muted p-2 border border-app-border">
                <div className="text-app-muted text-[13px]">{t('iotIncidents.detail.mlWater')}</div>
                <div className="text-app font-bold mt-0.5">{percent(incident.mlWaterRisk)}</div>
              </div>
            </div>
          </div>

          {/* Reasons List */}
          <div>
            <h4 className="text-app text-[13px] font-semibold uppercase tracking-wider mb-2">
              {t('iotIncidents.detail.reasons', { count: reasons.length })}
            </h4>
            {reasons.length > 0 ? (
              <ul className="space-y-1.5">
                {reasons.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-lg bg-danger/5 border border-danger/10 p-2.5 text-[13px] text-app"
                  >
                    <AlertTriangle size={14} className="text-danger mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-app-muted text-[13px] italic">
                {t('iotIncidents.detail.noReasons')}
              </p>
            )}
          </div>

          {/* Time & Occurrence info */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px]">
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">{t('iotIncidents.detail.firstDetected')}</span>
              <p className="text-app font-medium mt-1">{formatTime(incident.firstDetectedAt)}</p>
            </div>
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">{t('iotIncidents.detail.lastDetected')}</span>
              <p className="text-app font-medium mt-1">{formatTime(incident.lastDetectedAt)}</p>
            </div>
            <div className="rounded-lg border border-app-border p-2.5">
              <span className="text-app-muted">{t('iotIncidents.detail.occurrences')}</span>
              <p className="text-app font-bold mt-1 text-primary">
                {t('iotIncidents.table.occurrenceValue', { count: incident.occurrenceCount || 1 })}
              </p>
            </div>
          </div>

          {/* Event ID and Associated Telemetry */}
          <div className="rounded-lg bg-surface-muted p-3 text-[13px] border border-app-border space-y-1">
            <div className="flex justify-between">
              <span className="text-app-muted">{t('iotIncidents.detail.eventId')}</span>
              <span className="text-app font-mono">{incident.eventId}</span>
            </div>
            {incident.readingIds && incident.readingIds.length > 0 && (
              <div className="flex justify-between items-center pt-1">
                <span className="text-app-muted">{t('iotIncidents.detail.readings')}</span>
                <span className="text-app font-mono text-[13px] truncate max-w-xs">
                  {incident.readingIds.join(', ')}
                </span>
              </div>
            )}
          </div>

          {/* Resolution Note if resolved */}
          {incident.status === 'RESOLVED' && (
            <div className="rounded-xl border border-success/20 bg-success/5 p-4 text-[13px]">
              <div className="flex items-center gap-1.5 text-success font-semibold mb-1">
                <CheckCircle2 size={15} />
                {t('iotIncidents.detail.resolvedBy', {
                  name: incident.resolvedBy || t('iotIncidents.detail.system'),
                })}
                {incident.resolvedAt ? ` (${formatTime(incident.resolvedAt)})` : ''}
              </div>
              {incident.verdict && (
                <p className="text-app mt-1">
                  {t('iotIncidents.verdict.label')}{' '}
                  <span className={`${VERDICT_TONES[incident.verdict]} status-badge`}>
                    {t(`iotIncidents.verdict.options.${incident.verdict}`)}
                  </span>
                </p>
              )}
              <p className="text-app mt-2 whitespace-pre-wrap">
                {incident.resolutionNote || t('iotIncidents.detail.noNote')}
              </p>
            </div>
          )}

          {/* Resolve prompt form */}
          {canManage && isResolving && (
            <form
              onSubmit={handleResolveSubmit}
              className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4"
            >
              <fieldset>
                <legend className="text-app mb-2 block text-[13px] font-semibold">
                  {t('iotIncidents.verdict.label')} <span className="text-danger">*</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {VERDICTS.map((option) => (
                    <label
                      key={option}
                      className={`border-app-border bg-surface flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-[13px] ${verdict === option ? 'ring-primary ring-1' : ''}`}
                    >
                      <input
                        type="radio"
                        name="incident-verdict"
                        value={option}
                        checked={verdict === option}
                        onChange={() => setVerdict(option)}
                        className="accent-primary mt-0.5"
                      />
                      <span>
                        <span className="text-app block font-semibold">
                          {t(`iotIncidents.verdict.options.${option}`)}
                        </span>
                        <span className="text-app-muted">
                          {t(`iotIncidents.verdict.hints.${option}`)}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block text-[13px] font-semibold text-app">
                {t('iotIncidents.detail.resolutionNote')} <span className="text-danger">*</span>
              </label>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder={t('iotIncidents.detail.resolutionPlaceholder')}
                required
                rows={3}
                className="border-app-border bg-surface text-app w-full rounded-lg border p-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsResolving(false)}
                  disabled={actionLoading}
                  className="rounded-lg border border-app-border bg-surface px-3 py-1.5 text-[13px] font-semibold text-app hover:bg-surface-muted disabled:opacity-50"
                >
                  {t('iotIncidents.detail.cancel')}
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  className="text-[13px] px-3 py-1.5"
                  disabled={!resolutionNote.trim() || !verdict || actionLoading}
                >
                  {t('iotIncidents.detail.confirmResolve')}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-app-border flex items-center justify-between border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || actionLoading}
            className="rounded-lg border border-app-border bg-surface px-3 py-1.5 text-[13px] font-semibold text-app hover:bg-surface-muted disabled:opacity-50"
          >
            {t('iotIncidents.detail.close')}
          </button>

          <div className="flex items-center gap-2">
            {canManage && incident.status === 'OPEN' && (
              <Button
                type="button"
                variant="secondary"
                className="text-[13px] px-3 py-1.5"
                onClick={() => void handleAck()}
                disabled={isResolving || actionLoading}
              >
                {t('iotIncidents.detail.acknowledge')}
              </Button>
            )}

            {canManage && incident.status !== 'RESOLVED' && !isResolving && (
              <Button
                type="button"
                variant="primary"
                className="text-[13px] px-3 py-1.5"
                onClick={() => setIsResolving(true)}
                disabled={actionLoading}
              >
                {t('iotIncidents.detail.markResolved')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
