import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { FileText, ImagePlus, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { Dropdown } from '../../../common/components/Dropdown'
import { Modal } from '../../../common/components/Modal'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type { AttachmentRecord, RoomUtilityAccount, RoomUtilityBill } from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { roomUtilityApi } from '../api/room-utility.api'
import { RequiredMark } from '../../../common/components/RequiredMark'

const MAX_PROOFS = 5

/** Khung hộp thoại dùng chung của điện nước phòng. */
export function DialogShell({
  title,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /** Độ rộng hộp thoại; hóa đơn chi tiết dùng `xl` để chia hai cột. */
  size?: 'md' | 'lg' | 'xl'
}) {
  return (
    <Modal title={title} onClose={onClose} footer={footer} size={size} bodyClassName="space-y-4">
      {children}
    </Modal>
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
          <FilePreviewLink href={proof.url} fileName={proof.name} className="min-w-0 flex-1">
            <span className="text-app block truncate font-medium">{proof.name}</span>
            <span className="text-app-muted block">{proof.size}</span>
          </FilePreviewLink>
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

  // Chưa tải xong thành viên phòng thì vẫn có người đại diện để ô chọn không hiện nhầm "Không ghi người nộp".
  const members =
    account?.members ??
    (bill.representativeId ? [{ id: bill.representativeId, name: bill.representativeName }] : [])
  const payerOptions = [
    { value: '', label: t('roomUtility.collectedFromNone') },
    ...members.map((member) => ({
      value: member.id,
      label:
        member.id === bill.representativeId
          ? `${member.name} (${t('roomUtility.representative')})`
          : member.name,
    })),
  ]
  const canSubmit = receiptNo.trim().length > 0 && proofs.length > 0 && !uploading && !busy
  return (
    <DialogShell
      title={t('roomUtility.cashTitle', { room: bill.roomCode })}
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
        <span className="text-app mb-1 block font-semibold">{t('roomUtility.receiptNo')}
          <RequiredMark />
        </span>
        <input
          value={receiptNo}
          maxLength={60}
          onChange={(event) => setReceiptNo(event.target.value)}
          placeholder={t('roomUtility.receiptNoPlaceholder')}
          className="border-app-border bg-surface-muted text-app focus-token w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3"
        />
      </label>
      <div>
        <p className="text-app mb-1 font-semibold">{t('roomUtility.collectedFrom')}</p>
        <Dropdown
          value={collectedFrom}
          onChange={setCollectedFrom}
          options={payerOptions}
          ariaLabel={t('roomUtility.collectedFrom')}
          className="[&>button]:text-app"
        />
      </div>
      <div>
        <p className="text-app mb-1.5 font-semibold">{t('roomUtility.proofs')}
          <RequiredMark />
        </p>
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
    </DialogShell>
  )
}

/** Xem chứng từ thu tiền mặt đã lưu cùng hóa đơn. */
export function ProofsDialog({ bill, onClose }: { bill: RoomUtilityBill; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <DialogShell
      title={t('roomUtility.receipt', { no: bill.cashReceiptNo ?? '' })}
      onClose={onClose}
    >
      {bill.paidByName && (
        <p className="text-app">{t('roomUtility.paidByLabel', { name: bill.paidByName })}</p>
      )}
      {bill.cashNote && <p className="text-app-muted whitespace-pre-line">{bill.cashNote}</p>}
      <ProofList proofs={bill.cashProofs} />
    </DialogShell>
  )
}
