import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RefundRecipient } from '../../types'

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-app-muted">{label}</p>
      <p className="text-app truncate font-medium">{value || '—'}</p>
    </div>
  )
}

/**
 * Thông tin sinh viên nhận tiền hoàn + tài khoản ngân hàng, kèm nút copy số tài khoản.
 * Dùng chung cho modal hoàn tiền trả phòng / chuyển phòng và màn xem lại sau khi hoàn.
 */
export function RefundRecipientCard({ recipient }: { recipient: RefundRecipient | null }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  if (!recipient) return null

  const hasAccount = Boolean(recipient.accountNumber)
  const copyAccount = async () => {
    if (!recipient.accountNumber) return
    try {
      await navigator.clipboard.writeText(recipient.accountNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-3">
      <section className="border-app-border rounded-lg border p-3">
        <h3 className="text-app mb-2 font-semibold">{t('refundRecipient.studentInfo')}</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label={t('refundRecipient.fullName')} value={recipient.fullName} />
          <Field label={t('refundRecipient.studentCode')} value={recipient.studentCode} />
          <Field label={t('refundRecipient.faculty')} value={recipient.faculty} />
          <Field label={t('refundRecipient.className')} value={recipient.className} />
          <Field label={t('refundRecipient.phone')} value={recipient.phone} />
          <Field label={t('refundRecipient.email')} value={recipient.email} />
        </div>
      </section>

      <section className="border-app-border rounded-lg border p-3">
        <h3 className="text-app mb-2 font-semibold">{t('refundRecipient.bankAccount')}</h3>
        {!hasAccount && (
          <p className="soft-warning mb-2 rounded-lg p-2">{t('refundRecipient.noBankAccount')}</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label={t('refundRecipient.accountHolder')} value={recipient.accountHolder} />
          <div className="flex min-w-0 items-end justify-between gap-2">
            <Field label={t('refundRecipient.accountNumber')} value={recipient.accountNumber} />
            {hasAccount && (
              <button
                type="button"
                onClick={() => void copyAccount()}
                aria-label={t('refundRecipient.copyAccount')}
                className="text-primary interactive-muted flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-semibold"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? t('refundRecipient.copied') : t('refundRecipient.copy')}
              </button>
            )}
          </div>
          <Field label={t('refundRecipient.bankName')} value={recipient.bankName} />
          <Field label={t('refundRecipient.bankBranch')} value={recipient.bankBranch} />
        </div>
      </section>
    </div>
  )
}
