import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { CheckCircle2, ClipboardCheck, Droplets, Zap } from 'lucide-react'
import { getPendingCheckIn, submitCheckIn } from '../api/check-in.api'
import { AssetChecklist } from '../components/AssetChecklist'
import type { CheckInRecord } from '../../../common/types/check-in.type'
import { ROUTE_SEGMENTS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'

export function CheckInPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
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
          <h2 className="text-app text-sm font-semibold">{t('checkIn.noPendingCheckIn')}</h2>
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
    if (!allChecked || !hasSignature) {
      notify(t('checkIn.requireAllChecked'), 'warning')
      return
    }
    setIsSubmitting(true)
    try {
      const success = await submitCheckIn({
        recordId: record.id,
        assets: record.assets.map((a) => ({ id: a.id, status: a.status as 'ok' | 'issue' })),
        hasIssue,
        issueDescription: issueDesc,
        hasSignature,
      })
      if (success) {
        notify(t('checkIn.successAlert'), 'success')
        navigate(`/${ROUTE_SEGMENTS.student}`)
      } else {
        notify(t('checkIn.submitError'), 'error')
      }
    } catch {
      notify(t('checkIn.submitError'), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden">
      {/* Header */}
      <div className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('checkIn.title')}</h1>
        <p className="mt-1 text-sm text-app-muted">{t('checkIn.subtitle')}</p>
      </div>

      <div className="flex min-h-0 flex-1 gap-3">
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
        <div className="app-scrollbar flex w-[360px] shrink-0 flex-col gap-3 overflow-y-auto pb-2 pl-1 pr-1">
          {/* Registration Info */}
          <div className="shrink-0 rounded-xl border border-app-border bg-surface shadow-sm">
            <div className="border-b border-app-border px-4 py-3">
              <h3 className="text-app text-sm font-semibold">{t('checkIn.registrationInfo')}</h3>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div>
                <span className="text-app-muted text-[13px]">{t('checkIn.student')}</span>
                <p className="text-sm font-semibold text-app">
                  {record.studentName} - {record.studentId}
                </p>
              </div>
              <div>
                <span className="text-app-muted text-[13px]">{t('checkIn.location')}</span>
                <p className="text-sm font-semibold text-app">{record.location}</p>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <span className="text-app-muted text-[13px]">{t('checkIn.room')}</span>
                  <p className="text-sm font-semibold text-primary">{record.roomCode}</p>
                </div>
                <div className="flex-1">
                  <span className="text-app-muted text-[13px]">{t('checkIn.bed')}</span>
                  <p className="text-sm font-semibold text-success">{record.bedCode}</p>
                </div>
              </div>
              <div>
                <span className="text-app-muted text-[13px]">{t('checkIn.stayStartDate')}</span>
                <p className="text-sm font-semibold text-app">
                  {new Date(record.stayStartDate).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
          </div>

          {/* Initial Meters */}
          <div className="shrink-0 rounded-xl border border-app-border bg-surface shadow-sm">
            <div className="border-b border-app-border px-4 py-3">
              <h3 className="text-app text-sm font-semibold">{t('checkIn.initialMeters')}</h3>
              <p className="text-app-muted mt-0.5 text-[13px]">{t('checkIn.initialMetersDesc')}</p>
            </div>
            <div className="flex gap-3 p-4">
              <div className="flex flex-1 items-center gap-3 rounded-lg border border-app-border bg-surface-muted p-2.5">
                <div className="soft-warning flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                  <Zap size={16} />
                </div>
                <div>
                  <span className="text-app-muted text-[13px]">{t('checkIn.electricity')}</span>
                  <p className="text-app text-sm font-semibold">
                    {record.initialElectricity} <span className="text-[13px] font-normal">kWh</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-1 items-center gap-3 rounded-lg border border-app-border bg-surface-muted p-2.5">
                <div className="soft-secondary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                  <Droplets size={16} />
                </div>
                <div>
                  <span className="text-app-muted text-[13px]">{t('checkIn.water')}</span>
                  <p className="text-app text-sm font-semibold">
                    {record.initialWater} <span className="text-[13px] font-normal">m³</span>
                  </p>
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
              <p className="text-app text-[13px] font-medium leading-relaxed">
                {t('checkIn.confirmSignature')}
              </p>
            </label>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="bg-primary text-on-primary mt-4 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ClipboardCheck size={18} />
              {isSubmitting ? t('checkIn.submitting') : t('checkIn.submitBtn')}
            </button>
            {!allChecked && (
              <p className="text-danger mt-2 text-center text-[13px]">
                {t('checkIn.requireAllChecked')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
