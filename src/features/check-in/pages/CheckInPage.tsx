import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { CheckCircle2, ClipboardCheck, Droplets, Zap } from 'lucide-react'
import { getPendingCheckIn, submitCheckIn } from '../api/check-in.api'
import { AssetChecklist } from '../components/AssetChecklist'
import type { CheckInRecord } from '../types'
import { ROUTE_SEGMENTS } from '../../../app/router/route.constants'

export function CheckInPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [record, setRecord] = useState<CheckInRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [issueDesc, setIssueDesc] = useState('')
  const [hasSignature, setHasSignature] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    getPendingCheckIn()
      .then((data) => {
        setRecord(data)
      })
      .finally(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-app-border border-t-primary" />
      </div>
    )
  }

  if (!record) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 size={32} />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-bold text-app">{t('checkIn.noPendingCheckIn')}</h2>
          <p className="mt-1 text-sm text-app-muted">{t('checkIn.noPendingCheckInDesc')}</p>
        </div>
      </div>
    )
  }

  const handleUpdateAssetStatus = (id: string, status: 'ok' | 'issue') => {
    setRecord((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        assets: prev.assets.map((a) => (a.id === id ? { ...a, status } : a)),
      }
    })
  }

  const allChecked = record.assets.every((a) => a.status !== 'unchecked')
  const hasIssue = record.assets.some((a) => a.status === 'issue')

  const handleSubmit = async () => {
    if (!allChecked || !hasSignature) return
    setIsSubmitting(true)
    const success = await submitCheckIn({
      recordId: record.id,
      assets: record.assets.map((a) => ({ id: a.id, status: a.status as 'ok' | 'issue' })),
      hasIssue,
      issueDescription: issueDesc,
      hasSignature,
    })
    setIsSubmitting(false)
    if (success) {
      alert(t('checkIn.successAlert'))
      navigate(`/${ROUTE_SEGMENTS.student}`)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden">
      {/* Header */}
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-app">{t('checkIn.title')}</h1>
        <p className="mt-1 text-sm text-app-muted">{t('checkIn.subtitle')}</p>
      </div>

      <div className="flex min-h-0 flex-1 gap-6">
        {/* Left Column: Info & Checklist */}
        <div className="app-scrollbar flex min-w-0 flex-1 flex-col gap-6 overflow-y-auto pb-4 pr-2">
          <AssetChecklist
            assets={record.assets}
            onUpdateAssetStatus={handleUpdateAssetStatus}
            issueDescription={issueDesc}
            onChangeIssueDescription={setIssueDesc}
          />
        </div>

        {/* Right Column: Info Summary & Submit */}
        <div className="app-scrollbar flex w-[400px] shrink-0 flex-col gap-4 overflow-y-auto pb-2 pl-1 pr-1">
          {/* Registration Info */}
          <div className="shrink-0 rounded-xl border border-app-border bg-surface shadow-sm">
            <div className="border-b border-app-border px-4 py-3">
              <h3 className="text-base font-bold text-app">{t('checkIn.registrationInfo')}</h3>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div>
                <span className="text-xs text-app-muted">{t('checkIn.student')}</span>
                <p className="text-sm font-semibold text-app">{record.studentName} - {record.studentId}</p>
              </div>
              <div>
                <span className="text-xs text-app-muted">{t('checkIn.location')}</span>
                <p className="text-sm font-semibold text-app">{record.location}</p>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <span className="text-xs text-app-muted">{t('checkIn.room')}</span>
                  <p className="text-sm font-semibold text-primary">{record.roomCode}</p>
                </div>
                <div className="flex-1">
                  <span className="text-xs text-app-muted">{t('checkIn.bed')}</span>
                  <p className="text-sm font-semibold text-success">{record.bedCode}</p>
                </div>
              </div>
              <div>
                <span className="text-xs text-app-muted">{t('checkIn.stayStartDate')}</span>
                <p className="text-sm font-semibold text-app">
                  {new Date(record.stayStartDate).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
          </div>

          {/* Initial Meters */}
          <div className="shrink-0 rounded-xl border border-app-border bg-surface shadow-sm">
            <div className="border-b border-app-border px-4 py-3">
              <h3 className="text-base font-bold text-app">{t('checkIn.initialMeters')}</h3>
              <p className="mt-0.5 text-xs text-app-muted">{t('checkIn.initialMetersDesc')}</p>
            </div>
            <div className="flex gap-3 p-4">
              <div className="flex flex-1 items-center gap-3 rounded-lg border border-app-border bg-surface-muted p-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <Zap size={16} />
                </div>
                <div>
                  <span className="text-xs text-app-muted">{t('checkIn.electricity')}</span>
                  <p className="text-base font-bold text-app">{record.initialElectricity} <span className="text-xs font-normal">kWh</span></p>
                </div>
              </div>
              <div className="flex flex-1 items-center gap-3 rounded-lg border border-app-border bg-surface-muted p-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <Droplets size={16} />
                </div>
                <div>
                  <span className="text-xs text-app-muted">{t('checkIn.water')}</span>
                  <p className="text-base font-bold text-app">{record.initialWater} <span className="text-xs font-normal">m³</span></p>
                </div>
              </div>
            </div>
          </div>

          {/* Confirmation & Submit */}
          <div className="shrink-0 rounded-xl border border-primary/20 bg-primary/5 p-4 shadow-sm">
            <label className="flex cursor-pointer items-start gap-3">
              <div className="mt-0.5">
                <input
                  type="checkbox"
                  checked={hasSignature}
                  onChange={(e) => setHasSignature(e.target.checked)}
                  className="h-4 w-4 rounded border-app-border text-primary focus:ring-primary"
                />
              </div>
              <p className="text-xs font-medium leading-relaxed text-app">
                {t('checkIn.confirmSignature')}
              </p>
            </label>
            
            <button
              type="button"
              disabled={!allChecked || !hasSignature || isSubmitting}
              onClick={handleSubmit}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ClipboardCheck size={18} />
              {isSubmitting ? t('checkIn.submitting') : t('checkIn.submitBtn')}
            </button>
            {!allChecked && (
              <p className="mt-2 text-center text-xs text-danger">
                {t('checkIn.requireAllChecked')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
