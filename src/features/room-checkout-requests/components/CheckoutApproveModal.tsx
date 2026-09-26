/*eslint-disable */
import { AlertTriangle, FileText, ImagePlus, Landmark, Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  AttachmentRecord,
  CostResponsibility,
  RoomCheckoutApproveAssetEvaluation,
  RoomCheckoutChecklistAsset,
  RoomCheckoutExtraCharge,
  RoomCheckoutRefundPreview,
} from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import {
  roomCheckoutRequestApi,
  type RoomCheckoutApproveBody,
} from '../api/room-checkout-request.api'

const MAX_PROOFS = 5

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
 * Modal duyệt yêu cầu trả phòng: BQL kiểm tra từng tài sản (đối chiếu biên bản nhận phòng), nhập
 * khoản phát sinh và — khi sau cấn trừ nợ KTX còn phải chi trả tiền thuê cho sinh viên — bắt buộc
 * đính kèm chứng từ hoàn trả. Bảng cấn trừ tự tính lại theo đền bù đang nhập; `refund-preview` chỉ
 * là mức tối đa, BE mới là nguồn sự thật nên khi `approve` lỗi sẽ tải lại preview.
 */
export function CheckoutApproveModal({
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
  onSubmit: (body: RoomCheckoutApproveBody) => Promise<void>
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const [checklist, setChecklist] = useState<RoomCheckoutChecklistAsset[]>([])
  const [preview, setPreview] = useState<RoomCheckoutRefundPreview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [drafts, setDrafts] = useState<Record<string, AssetEvaluationDraft>>({})
  const [extraCharges, setExtraCharges] = useState<RoomCheckoutExtraCharge[]>([])
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [proofs, setProofs] = useState<AttachmentRecord[]>([])
  const [isUploadingProof, setIsUploadingProof] = useState(false)
  const [refundNote, setRefundNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const loadPreview = useCallback(async () => {
    try {
      setPreview(await roomCheckoutRequestApi.previewRefund(requestId))
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }, [requestId, notify])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    Promise.all([
      roomCheckoutRequestApi.getAssetChecklist(requestId),
      roomCheckoutRequestApi.previewRefund(requestId),
    ])
      .then(([assets, refundPreview]) => {
        if (cancelled) return
        setChecklist(assets)
        setPreview(refundPreview)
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

  const handleProofFiles = async (files: File[]) => {
    const remaining = MAX_PROOFS - proofs.length
    if (remaining <= 0 || !files.length) return
    setIsUploadingProof(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, remaining))
      setProofs((current) => [...current, ...uploaded])
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsUploadingProof(false)
    }
  }

  const validCharges = extraCharges.filter((charge) => charge.title.trim() && charge.amount > 0)
  const compensation = Object.values(drafts).reduce(
    (sum, draft) =>
      draft.status === 'issue' && draft.costResponsibility === 'student'
        ? sum + (Number(draft.costAmount) || 0)
        : sum,
    0,
  )
  const extraTotal = validCharges.reduce((sum, charge) => sum + charge.amount, 0)

  // Tự tính lại phần cấn trừ theo đền bù đang nhập: payout = max(0, hoàn − nợ − đền bù)
  const settlement = useMemo(() => {
    const refund = preview?.refundAmount ?? 0
    const debt = (preview?.outstandingDebt ?? 0) + compensation + extraTotal
    return {
      refund,
      debt,
      offset: Math.min(refund, debt),
      payout: Math.max(0, refund - debt),
      remainingDebt: Math.max(0, debt - refund),
    }
  }, [preview, compensation, extraTotal])

  const needsProof = settlement.payout > 0
  const canSubmit =
    !isLoading &&
    !isSubmitting &&
    !isUploadingProof &&
    (!needsProof || (confirmed && proofs.length > 0))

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
      await onSubmit({
        assetEvaluations,
        extraCharges: validCharges,
        // BE bỏ qua chứng từ khi không có khoản chi trả nên chỉ gửi khi thật sự cần
        refund: needsProof
          ? { proofAttachmentIds: proofs.map((item) => item.id), note: refundNote.trim() }
          : undefined,
      })
    } catch {
      // Lỗi đã được thông báo ở trang; preview có thể đã cũ (vd nợ vừa đổi) nên tải lại
      await loadPreview()
    }
  }

  const updateCharge = (index: number, patch: Partial<RoomCheckoutExtraCharge>) =>
    setExtraCharges((current) =>
      current.map((charge, chargeIndex) =>
        chargeIndex === index ? { ...charge, ...patch } : charge,
      ),
    )

  const months = (value: number) => new Intl.NumberFormat(locale).format(value)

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
            {t('roomCheckout.approveModal.title')}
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
          <p className="text-app-muted">{t('roomCheckout.approveModal.hint')}</p>

          {isLoading && (
            <div className="flex justify-center py-6">
              <span className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          )}

          {!isLoading && preview && (
            <section className="border-app-border bg-surface-muted space-y-1.5 rounded-lg border p-3">
              <h3 className="text-app font-semibold">{t('roomCheckout.approveModal.summary')}</h3>
              <SummaryRow
                label={t('roomCheckout.details.rentRefundAmount')}
                value={money(settlement.refund)}
              />
              {preview.monthlyRentPrice !== null &&
                preview.remainingMonths !== null &&
                preview.usedMonths !== null &&
                preview.totalMonths !== null && (
                  <p className="text-app-muted leading-5">
                    {t('roomCheckout.details.refundFormula', {
                      monthly: money(preview.monthlyRentPrice),
                      remaining: months(preview.remainingMonths),
                      used: months(preview.usedMonths),
                      total: months(preview.totalMonths),
                    })}
                  </p>
                )}
              <SummaryRow
                label={t('roomCheckout.approveModal.outstandingDebt')}
                value={`− ${money(preview.outstandingDebt ?? 0)}`}
              />
              {(compensation > 0 || extraTotal > 0) && (
                <SummaryRow
                  label={t('roomCheckout.approveModal.compensationEntered')}
                  value={`− ${money(compensation + extraTotal)}`}
                />
              )}
              <div className="border-app-border border-t pt-1.5">
                {settlement.remainingDebt > 0 ? (
                  <SummaryRow
                    strong
                    label={t('roomCheckout.approveModal.studentStillOwes')}
                    value={money(settlement.remainingDebt)}
                  />
                ) : (
                  <SummaryRow
                    strong
                    label={t('roomCheckout.approveModal.dormitoryPays')}
                    value={money(settlement.payout)}
                  />
                )}
              </div>
              {settlement.remainingDebt > 0 && (
                <p className="text-app-muted leading-5">
                  {t('roomCheckout.approveModal.awaitingSettlementHint')}
                </p>
              )}
            </section>
          )}

          {!isLoading && (
            <section className="space-y-2">
              <h3 className="text-app font-semibold">{t('roomCheckout.approveModal.assets')}</h3>
              {checklist.length === 0 && (
                <p className="text-app-muted py-3 text-center">
                  {t('roomCheckout.approveModal.noAssets')}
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
                          {baseline.evidence.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {baseline.evidence.map((item) => (
                                <a
                                  key={item.id}
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={item.name}
                                >
                                  <img
                                    src={item.url}
                                    alt={item.name}
                                    className="h-10 w-10 rounded-md object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {draft.status === 'issue' && (
                      <div className="mt-3 space-y-2.5">
                        <Dropdown
                          value={draft.issueType}
                          onChange={(value) => updateDraft(asset.id, { issueType: value })}
                          options={['damaged', 'missing', 'notWorking', 'abnormal'].map(
                            (value) => ({
                              value,
                              label: t(`checkIn.issueTypes.${value}`),
                            }),
                          )}
                        />
                        <textarea
                          value={draft.note}
                          onChange={(event) => updateDraft(asset.id, { note: event.target.value })}
                          placeholder={t('roomCheckout.approveModal.notePlaceholder')}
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
                            placeholder={t('roomCheckout.approveModal.costAmount')}
                            className="border-app-border bg-surface-muted text-app focus-token w-40 rounded-lg border p-2"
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
            <section className="space-y-2">
              <h3 className="text-app font-semibold">{t('roomCheckout.details.extraCharges')}</h3>
              {extraCharges.map((charge, index) => (
                <div
                  key={index}
                  className="border-app-border grid grid-cols-[1fr_120px_auto] gap-2 rounded-lg border p-2"
                >
                  <input
                    value={charge.title}
                    onChange={(event) => updateCharge(index, { title: event.target.value })}
                    placeholder={t('roomCheckout.details.chargeTitle')}
                    className="border-app-border bg-surface-muted text-app rounded-md border px-2 py-1.5"
                  />
                  <input
                    type="number"
                    min={0}
                    value={charge.amount || ''}
                    onChange={(event) =>
                      updateCharge(index, { amount: Number(event.target.value) })
                    }
                    placeholder={t('roomCheckout.details.chargeAmount')}
                    className="border-app-border bg-surface-muted text-app rounded-md border px-2 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExtraCharges((current) => current.filter((_, i) => i !== index))
                    }
                    aria-label={t('common.delete')}
                    className="text-danger interactive-muted grid place-items-center rounded-md px-1"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setExtraCharges((current) => [
                    ...current,
                    { title: '', relatedAsset: null, amount: 0, note: null },
                  ])
                }
                className="border-primary text-primary interactive-muted flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 font-semibold"
              >
                <Plus size={15} /> {t('roomCheckout.details.addCharge')}
              </button>
            </section>
          )}

          {!isLoading && needsProof && (
            <section className="border-app-border space-y-3 rounded-lg border p-3">
              <div className="flex items-center gap-2.5">
                <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
                  <Landmark size={18} />
                </span>
                <div>
                  <h3 className="text-app font-semibold">
                    {t('roomCheckout.approveModal.proofTitle')}
                  </h3>
                  <p className="text-app-muted">
                    {t('roomCheckout.approveModal.proofSubtitle', {
                      amount: money(settlement.payout),
                    })}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-app mb-1.5 font-semibold">
                  {t('roomCheckout.approveModal.proofLabel')} *
                </p>
                <label
                  className={`border-primary text-primary flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-3 font-semibold ${proofs.length >= MAX_PROOFS ? 'pointer-events-none opacity-50' : ''}`}
                >
                  <ImagePlus size={17} />
                  {isUploadingProof
                    ? t('common.loading', { defaultValue: 'Đang tải...' })
                    : t('roomCheckout.approveModal.upload')}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,application/pdf"
                    multiple
                    disabled={isUploadingProof || proofs.length >= MAX_PROOFS}
                    className="hidden"
                    onChange={(event) => {
                      void handleProofFiles(Array.from(event.target.files ?? []))
                      event.target.value = ''
                    }}
                  />
                </label>
                <p className="text-app-muted mt-1">
                  {t('roomCheckout.approveModal.uploadHint', { max: MAX_PROOFS })}
                </p>
                {proofs.length > 0 && (
                  <ul className="mt-2 space-y-2">
                    {proofs.map((proof) => (
                      <li
                        key={proof.id}
                        className="border-app-border flex items-center gap-2 rounded-lg border p-2"
                      >
                        {proof.kind === 'image' ? (
                          <img
                            src={proof.url}
                            alt={proof.name}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="soft-danger grid h-10 w-10 shrink-0 place-items-center rounded-lg">
                            <FileText size={16} />
                          </span>
                        )}
                        <a
                          href={proof.url}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-0 flex-1"
                        >
                          <span className="text-app block truncate font-medium">{proof.name}</span>
                          <span className="text-app-muted block">{proof.size}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setProofs((current) => current.filter((item) => item.id !== proof.id))
                          }
                          aria-label={t('common.delete')}
                          className="text-app-muted interactive-muted rounded-lg p-1"
                        >
                          <X size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <label className="block">
                <span className="text-app mb-1 block font-semibold">
                  {t('roomCheckout.approveModal.noteLabel')}
                </span>
                <textarea
                  value={refundNote}
                  onChange={(event) => setRefundNote(event.target.value)}
                  placeholder={t('roomCheckout.approveModal.refundNotePlaceholder')}
                  rows={2}
                  maxLength={300}
                  className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
                />
              </label>

              <label className="border-app-border bg-surface-muted text-app flex items-start gap-2 rounded-lg border p-3">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="accent-primary mt-0.5"
                />
                <span>
                  {t('roomCheckout.approveModal.confirmLabel', {
                    amount: money(settlement.payout),
                  })}
                </span>
              </label>
            </section>
          )}
        </div>

        <div className="border-app-border flex shrink-0 items-center justify-end gap-2 border-t p-4">
          {!canSubmit && !isLoading && !isSubmitting && needsProof && (
            <p className="text-app-muted mr-auto">{t('roomCheckout.approveModal.requiredHint')}</p>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={!canSubmit} onClick={() => void handleSubmit()}>
            {t('roomCheckout.actions.approve')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={strong ? 'text-app font-semibold' : 'text-app-muted'}>{label}</span>
      <span className={`text-app ${strong ? 'text-base font-semibold' : 'font-medium'}`}>
        {value}
      </span>
    </div>
  )
}
