import { FileText, ImagePlus, Megaphone, Receipt, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  AttachmentRecord,
  RoomUtilityAccount,
  RoomUtilityBill,
  RoomUtilityReport,
} from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { roomUtilityApi } from '../api/room-utility.api'

const MAX_PROOFS = 5

function Shell({
  title,
  icon,
  onClose,
  children,
  footer,
}: {
  title: string
  icon: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4 text-[13px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-2xl">
        <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full">
              {icon}
            </span>
            <h2 className="text-app text-[16px] font-semibold">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="border-app-border flex shrink-0 items-center justify-end gap-2 border-t p-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

function ProofList({
  proofs,
  onRemove,
}: {
  proofs: { id: string; name: string; size: string; kind: string; url: string }[]
  onRemove?: (id: string) => void
}) {
  const { t } = useTranslation()
  return (
    <ul className="space-y-2">
      {proofs.map((proof) => (
        <li
          key={proof.id}
          className="border-app-border flex items-center gap-2 rounded-lg border p-2"
        >
          {proof.kind.toLowerCase() === 'image' ? (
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
          <a href={proof.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1">
            <span className="text-app block truncate font-medium">{proof.name}</span>
            <span className="text-app-muted block">{proof.size}</span>
          </a>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(proof.id)}
              aria-label={t('common.delete')}
              className="text-app-muted interactive-muted rounded-lg p-1"
            >
              <X size={16} />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** BQL thu tiền mặt tại văn phòng: số biên lai + chứng từ (bắt buộc) rồi đánh dấu hóa đơn đã đóng. */
export function CashPaymentModal({
  bill,
  onClose,
  onDone,
}: {
  bill: RoomUtilityBill
  onClose: () => void
  onDone: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [account, setAccount] = useState<RoomUtilityAccount | null>(null)
  const [receiptNo, setReceiptNo] = useState('')
  const [collectedFrom, setCollectedFrom] = useState(bill.representativeId ?? '')
  const [note, setNote] = useState('')
  const [proofs, setProofs] = useState<AttachmentRecord[]>([])
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const fail = (e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error')

  useEffect(() => {
    roomUtilityApi
      .detail(bill.roomId)
      .then(setAccount)
      .catch(() => undefined)
  }, [bill.roomId])

  const upload = async (files: File[]) => {
    const remaining = MAX_PROOFS - proofs.length
    if (remaining <= 0 || !files.length) return
    setUploading(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, remaining))
      setProofs((current) => [...current, ...uploaded])
    } catch (e) {
      fail(e)
    } finally {
      setUploading(false)
    }
  }

  const submit = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.cashPayment({
        billId: bill.id,
        receiptNo: receiptNo.trim(),
        collectedFrom: collectedFrom || null,
        note: note.trim() || null,
        attachmentIds: proofs.map((proof) => proof.id),
      })
      notify(t('roomUtility.cashDone'), 'success')
      onDone()
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const canSubmit = receiptNo.trim().length > 0 && proofs.length > 0 && !uploading && !busy
  return (
    <Shell
      title={t('roomUtility.cashTitle', { room: bill.roomCode })}
      icon={<Receipt size={18} />}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void submit()} disabled={!canSubmit}>
            {busy ? t('roomUtility.loading') : t('roomUtility.confirmCash')}
          </Button>
        </>
      }
    >
      <div className="border-app-border bg-surface-muted rounded-lg border p-3">
        <p className="text-app-muted">{t('roomUtility.cashAmount')}</p>
        <p className="text-app text-xl font-semibold">
          {new Intl.NumberFormat(i18n.language).format(bill.amount)} ₫
        </p>
      </div>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">{t('roomUtility.receiptNo')} *</span>
        <input
          value={receiptNo}
          maxLength={60}
          onChange={(event) => setReceiptNo(event.target.value)}
          placeholder={t('roomUtility.receiptNoPlaceholder')}
          className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
        />
      </label>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">{t('roomUtility.collectedFrom')}</span>
        <select
          value={collectedFrom}
          onChange={(event) => setCollectedFrom(event.target.value)}
          className="border-app-border bg-surface-muted text-app w-full rounded-lg border p-2.5"
        >
          <option value="">{t('roomUtility.collectedFromNone')}</option>
          {(account?.members ?? []).map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
              {member.id === bill.representativeId ? ` (${t('roomUtility.representative')})` : ''}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="text-app mb-1.5 font-semibold">{t('roomUtility.proofs')} *</p>
        <label
          className={`border-primary text-primary flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-3 font-semibold ${proofs.length >= MAX_PROOFS ? 'pointer-events-none opacity-50' : ''}`}
        >
          <ImagePlus size={17} />
          {uploading ? t('roomUtility.uploading') : t('roomUtility.addProof')}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            multiple
            disabled={uploading || proofs.length >= MAX_PROOFS}
            className="hidden"
            onChange={(event) => {
              void upload(Array.from(event.target.files ?? []))
              event.target.value = ''
            }}
          />
        </label>
        <p className="text-app-muted mt-1">{t('roomUtility.proofHint')}</p>
        {proofs.length > 0 && (
          <div className="mt-2">
            <ProofList
              proofs={proofs.map((p) => ({ ...p, kind: String(p.kind) }))}
              onRemove={(id) => setProofs((current) => current.filter((item) => item.id !== id))}
            />
          </div>
        )}
      </div>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">{t('roomUtility.cashNote')}</span>
        <textarea
          value={note}
          rows={2}
          maxLength={1000}
          onChange={(event) => setNote(event.target.value)}
          className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
        />
      </label>
    </Shell>
  )
}

/** BQL xem các báo cáo "trưởng phòng đã thu tiền mà chưa đóng" của một hóa đơn. */
export function ReportsDialog({ bill, onClose }: { bill: RoomUtilityBill; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [rows, setRows] = useState<RoomUtilityReport[] | null>(null)
  useEffect(() => {
    roomUtilityApi
      .reports(bill.id)
      .then(setRows)
      .catch((e: unknown) => {
        setRows([])
        notify(localizeSystemText(getErrorMessage(e), t), 'error')
      })
  }, [bill.id, notify, t])
  return (
    <Shell
      title={t('roomUtility.reportsTitle', { room: bill.roomCode })}
      icon={<Megaphone size={18} />}
      onClose={onClose}
    >
      {rows === null ? (
        <p className="text-app-muted">{t('roomUtility.loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-app-muted">{t('roomUtility.noReports')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((report) => (
            <li key={report.id} className="border-app-border rounded-lg border p-3">
              <p className="text-app font-semibold">
                {report.reporterName} → {report.representativeName}
              </p>
              <p className="text-app-muted text-[12px]">
                {new Date(report.createdAt).toLocaleString(i18n.language, {
                  timeZone: 'Asia/Ho_Chi_Minh',
                })}
              </p>
              <p className="text-app mt-1 whitespace-pre-line">{report.content}</p>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}

/** Xem chứng từ thu tiền mặt đã lưu cùng hóa đơn. */
export function ProofsDialog({ bill, onClose }: { bill: RoomUtilityBill; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Shell
      title={t('roomUtility.receipt', { no: bill.cashReceiptNo ?? '' })}
      icon={<Receipt size={18} />}
      onClose={onClose}
    >
      {bill.paidByName && (
        <p className="text-app">{t('roomUtility.paidByLabel', { name: bill.paidByName })}</p>
      )}
      {bill.cashNote && <p className="text-app-muted whitespace-pre-line">{bill.cashNote}</p>}
      <ProofList proofs={bill.cashProofs} />
    </Shell>
  )
}

/** Sinh viên báo trưởng phòng đã thu tiền mà chưa đóng (trước mốc ghi lỗi). */
export function ReportRepresentativeModal({
  bill,
  onClose,
  onDone,
}: {
  bill: RoomUtilityBill
  onClose: () => void
  onDone: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.report(bill.id, content.trim())
      notify(t('roomUtility.reportSent'), 'success')
      onDone()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  const deadline = new Date(bill.violationAt).toLocaleString(i18n.language, {
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  return (
    <Shell
      title={t('roomUtility.reportTitle')}
      icon={<Megaphone size={18} />}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void submit()} disabled={busy || content.trim().length < 10}>
            {busy ? t('roomUtility.loading') : t('roomUtility.reportSubmit')}
          </Button>
        </>
      }
    >
      <p className="soft-warning rounded-lg p-3">{t('roomUtility.reportHint', { deadline })}</p>
      <textarea
        value={content}
        rows={4}
        minLength={10}
        maxLength={1000}
        onChange={(event) => setContent(event.target.value)}
        placeholder={t('roomUtility.reportPlaceholder')}
        className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
      />
    </Shell>
  )
}
