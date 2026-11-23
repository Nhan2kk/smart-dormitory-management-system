/*eslint-disable */
import { AlertTriangle, ImagePlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  AttachmentRecord,
  CostResponsibility,
  RoomCheckoutApproveAssetEvaluation,
  RoomCheckoutChecklistAsset,
} from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import {
  roomTransferRequestApi,
  type RoomTransferInspectBody,
} from '../api/room-transfer-request.api'

type AssetEvaluationDraft = {
  status: 'ok' | 'issue'
  issueType: string
  note: string
  costAmount: string
  costResponsibility: CostResponsibility
  evidence: AttachmentRecord[]
}

const EMPTY_DRAFT: AssetEvaluationDraft = {
  status: 'ok',
  issueType: 'damaged',
  note: '',
  costAmount: '',
  costResponsibility: 'none',
  evidence: [],
}

/**
 * Modal BQL kiểm tra tài sản phòng cũ trước khi chuyển phòng (sau khi đã hẹn ngày): từng tài sản có tình
 * trạng, ảnh minh chứng và chi phí đền bù. Đền bù do sinh viên chịu chỉ được lập hoá đơn khi BQL duyệt yêu
 * cầu. Lưu xong BE chuyển yêu cầu sang "Đã kiểm tra · chờ duyệt".
 */
export function TransferInspectionModal({
  requestId,
  money,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  requestId: string
  money: (value: number) => string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (body: RoomTransferInspectBody) => Promise<void>
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [checklist, setChecklist] = useState<RoomCheckoutChecklistAsset[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [drafts, setDrafts] = useState<Record<string, AssetEvaluationDraft>>({})
  const [note, setNote] = useState('')
  const [uploadingId, setUploadingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    roomTransferRequestApi
      .getAssetChecklist(requestId)
      .then((assets) => {
        if (!cancelled) setChecklist(assets)
      })
      .catch((e) => {
        if (!cancelled) notify(getErrorMessage(e), 'error')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [requestId])

  const getDraft = (assetId: string): AssetEvaluationDraft => drafts[assetId] ?? EMPTY_DRAFT
  const updateDraft = (assetId: string, patch: Partial<AssetEvaluationDraft>) =>
    setDrafts((current) => ({
      ...current,
      [assetId]: { ...(current[assetId] ?? EMPTY_DRAFT), ...patch },
    }))

  const handleEvidenceFiles = async (assetId: string, files: File[]) => {
    if (!files.length) return
    setUploadingId(assetId)
    try {
      const uploaded = await attachmentApi.uploadAll(files)
      setDrafts((current) => {
        const draft = current[assetId] ?? EMPTY_DRAFT
        return { ...current, [assetId]: { ...draft, evidence: [...draft.evidence, ...uploaded] } }
      })
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setUploadingId(null)
    }
  }

  const compensation = Object.values(drafts).reduce(
    (sum, draft) =>
      draft.status === 'issue' && draft.costResponsibility === 'student'
        ? sum + (Number(draft.costAmount) || 0)
        : sum,
    0,
  )

  const handleSubmit = async () => {
    const assetEvaluations: RoomCheckoutApproveAssetEvaluation[] = Object.entries(drafts)
      .filter(([, draft]) => draft.status === 'issue')
      .map(([assetId, draft]) => ({
        assetId,
        status: 'issue',
        issueType: draft.issueType,
        note: draft.note || undefined,
        evidenceAttachmentIds: draft.evidence.map((item) => item.id),
        costAmount: draft.costAmount ? Number(draft.costAmount) : undefined,
        costResponsibility: draft.costAmount ? draft.costResponsibility : 'none',
      }))
    try {
      await onSubmit({ note: note.trim() || undefined, assetEvaluations })
    } catch {
      // Lỗi đã được thông báo ở trang
    }
  }

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">
            {t('roomTransfer.inspectModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <p className="text-app-muted leading-5">{t('roomTransfer.inspectModal.hint')}</p>

          {isLoading ? (
            <div className="flex justify-center py-6">
              <span className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          ) : (
            <section className="space-y-2">
              <h3 className="text-app font-semibold">{t('roomTransfer.inspectModal.assets')}</h3>
              {checklist.length === 0 && (
                <p className="text-app-muted py-3 text-center">
                  {t('roomTransfer.inspectModal.noAssets')}
                </p>
              )}
              {checklist.map((asset) => {
                const draft = getDraft(asset.id)
                const baseline = asset.checkInBaseline
                return (
                  <div key={asset.id} className="border-app-border rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <strong className="text-app">{asset.name}</strong>
                        <p className="text-app-muted">{asset.code}</p>
                      </div>
                      <div className="flex shrink-0 gap-3">
                        {(['ok', 'issue'] as const).map((value) => (
                          <label key={value} className="text-app flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={draft.status === value}
                              onChange={() => updateDraft(asset.id, { status: value })}
                              className="accent-primary"
                            />
                            {t(`roomTransfer.assetStatus.${value}`)}
                          </label>
                        ))}
                      </div>
                    </div>
                    {baseline?.status === 'issue' && (
                      <div className="soft-warning mt-2.5 flex items-start gap-2 rounded-lg p-2.5 leading-5">
                        <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {t('roomCheckout.approveModal.baselineTitle')}
                            {baseline.issueType
                              ? ` · ${t(`checkIn.issueTypes.${baseline.issueType}`, { defaultValue: baseline.issueType })}`
                              : ''}
                          </p>
                          {baseline.note && <p>{baseline.note}</p>}
                        </div>
                      </div>
                    )}
                    {draft.status === 'issue' && (
                      <div className="mt-3 space-y-2.5">
                        <Dropdown
                          value={draft.issueType}
                          onChange={(value) => updateDraft(asset.id, { issueType: value })}
                          options={['damaged', 'missing', 'notWorking', 'abnormal'].map(
                            (value) => ({ value, label: t(`checkIn.issueTypes.${value}`) }),
                          )}
                        />
                        <textarea
                          value={draft.note}
                          onChange={(event) => updateDraft(asset.id, { note: event.target.value })}
                          placeholder={t('roomTransfer.inspectModal.notePlaceholder')}
                          rows={2}
                          className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-2.5"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="number"
                            min={0}
                            value={draft.costAmount}
                            onChange={(event) =>
                              updateDraft(asset.id, { costAmount: event.target.value })
                            }
                            placeholder={t('roomTransfer.inspectModal.costAmount')}
                            className="border-app-border bg-surface-muted text-app focus-token w-40 h-[var(--control-height)] rounded-[var(--control-radius)] border px-2"
                          />
                          {(['none', 'student', 'dormitory'] as const).map((value) => (
                            <label key={value} className="text-app flex items-center gap-1.5">
                              <input
                                type="radio"
                                checked={draft.costResponsibility === value}
                                onChange={() =>
                                  updateDraft(asset.id, { costResponsibility: value })
                                }
                                className="accent-primary"
                              />
                              {t(`supportMaintenance.costResponsibility.${value}`)}
                            </label>
                          ))}
                        </div>
                        <label className="border-primary text-primary flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-2 font-semibold">
                          <ImagePlus size={15} />
                          {uploadingId === asset.id
                            ? t('common.loading', { defaultValue: 'Đang tải...' })
                            : t('checkIn.uploadEvidence')}
                          <input
                            type="file"
                            accept="image/png,image/jpeg"
                            multiple
                            disabled={uploadingId === asset.id}
                            className="hidden"
                            onChange={(event) => {
                              void handleEvidenceFiles(
                                asset.id,
                                Array.from(event.target.files ?? []),
                              )
                              event.target.value = ''
                            }}
                          />
                        </label>
                        {draft.evidence.length > 0 && (
                          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                            {draft.evidence.map((item) => (
                              <img
                                key={item.id}
                                src={item.url}
                                alt={item.name}
                                className="aspect-square rounded-lg object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </section>
          )}

          {!isLoading && (
            <div className="border-app-border bg-surface-muted flex items-center justify-between gap-3 rounded-lg border p-3">
              <span className="text-app font-semibold">
                {t('roomTransfer.inspectModal.compensationTotal')}
              </span>
              <span className="text-app text-base font-semibold">{money(compensation)}</span>
            </div>
          )}

          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('roomTransfer.details.processingNote')}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('roomTransfer.details.notePlaceholder')}
              rows={2}
              className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
            />
          </label>
        </div>

        <div className="border-app-border flex shrink-0 items-center justify-end gap-2 border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={isLoading || isSubmitting} onClick={() => void handleSubmit()}>
            {t('roomTransfer.actions.saveInspection')}
          </Button>
        </div>
      </div>
    </div>
  )
}
