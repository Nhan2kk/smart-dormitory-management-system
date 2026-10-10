import { Check, CircleX, Clock3, Copy, Info, Loader2, RefreshCw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../Button/button'
import { formatVnd } from './format'
import type { SepayPaymentState } from './useSepayPayment'

export type SepaySuccessRow = { label: string; value: string }

const date = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
const countdown = (ms: number) => {
  const total = Math.floor(ms / 1000)
  const pad = (value: number) => value.toString().padStart(2, '0')
  const clock = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
  return total >= 3600 ? `${pad(Math.floor(total / 3600))}:${clock}` : clock
}

function CopyRow({
  label,
  value,
  display,
  highlight = false,
}: {
  label: string
  value: string
  display?: string
  highlight?: boolean
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${
        highlight ? 'soft-primary' : 'bg-surface-muted'
      }`}
    >
      <div className="min-w-0">
        <p className="text-app-muted text-[12px]">{label}</p>
        <p className="text-app truncate text-[15px] font-semibold tabular-nums">
          {display ?? value}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void navigator.clipboard.writeText(value).then(() => setCopied(true))}
        className="text-primary interactive-muted inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] font-semibold"
        aria-label={`${t('sepayPayment.copy')} ${label}`}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? t('sepayPayment.copied') : t('sepayPayment.copy')}
      </button>
    </div>
  )
}

/** Màn thành công: vòng tròn tự vẽ, dấu check vẽ sau, một vòng sóng lan ra (chạy một lần); chi tiết trồi lên lần lượt. */
function PaymentSuccess({
  hint,
  rows,
  actionLabel,
  onAction,
  onClose,
}: {
  hint: string
  rows: SepaySuccessRow[]
  actionLabel?: string
  onAction?: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center px-6 pb-6 pt-9 text-center">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('sepayPayment.close')}
        className="text-app-muted interactive-muted absolute right-3 top-3 rounded-lg p-1.5"
      >
        <X size={18} />
      </button>
      <h2
        id="sepay-payment-success-title"
        className="pay-success-rise text-app text-[19px] font-semibold tracking-tight"
        style={{ animationDelay: '0.05s' }}
      >
        {t('sepayPayment.success')}
      </h2>
      <div className="text-success relative mt-6 flex h-20 w-20 items-center justify-center">
        <span
          className="pay-success-ripple absolute inset-0 rounded-full bg-current"
          aria-hidden="true"
        />
        <svg viewBox="0 0 96 96" className="pay-success-icon relative h-20 w-20" aria-hidden="true">
          <circle cx="48" cy="48" r="40" className="fill-current opacity-[0.08]" />
          <circle
            cx="48"
            cy="48"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="pay-success-circle"
          />
          <path
            d="M31 49 L43 61 L66 37"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pay-success-check"
          />
        </svg>
      </div>
      <p
        className="pay-success-rise text-app-muted mt-5 text-sm leading-6"
        style={{ animationDelay: '1s' }}
      >
        {hint}
      </p>
      {rows.length > 0 && (
        <dl
          className="pay-success-rise border-app-border mt-5 w-full divide-y divide-[var(--color-app-border)] rounded-lg border text-left text-sm"
          style={{ animationDelay: '1.1s' }}
        >
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt className="text-app-muted">{row.label}</dt>
              <dd className="text-app text-right font-semibold tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div
        className="pay-success-rise mt-5 flex w-full flex-col gap-2 sm:flex-row"
        style={{ animationDelay: '1.2s' }}
      >
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          {t('sepayPayment.close')}
        </Button>
        {actionLabel && onAction && (
          <Button className="flex-1" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  )
}

/**
 * Hộp thoại thanh toán QR SePay dùng chung: QR + thông tin chuyển khoản, đếm ngược, tạo mã mới khi
 * hết hạn, màn thành công có hiệu ứng. Nội dung riêng của từng loại khoản truyền qua props.
 */
export function SepayPaymentDialog({
  title,
  subtitle,
  payment,
  deadlineLabel,
  success,
  closed,
  onClose,
}: {
  title: string
  subtitle?: string
  payment: SepayPaymentState
  /** Nhãn hạn cuối của khoản (vd. "Giữ chỗ đến"); chỉ hiện khi QR có deadline. */
  deadlineLabel?: string
  success: { hint: string; rows: SepaySuccessRow[]; actionLabel?: string; onAction?: () => void }
  closed: { message: string; actionLabel: string }
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { qr, phase, regenerate, qrRemaining, deadlineRemaining } = payment
  const paid = phase === 'paid'

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center mobile-overlay p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={paid ? 'sepay-payment-success-title' : 'sepay-payment-title'}
        className={`border-app-border bg-surface app-scrollbar relative max-h-[calc(100vh-32px)] w-full overflow-y-auto rounded-xl border shadow-xl ${
          paid ? 'max-w-[420px]' : phase === 'closed' ? 'max-w-[480px]' : 'max-w-[820px]'
        }`}
      >
        {!paid && (
          <header className="border-app-border flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <h2 id="sepay-payment-title" className="text-app text-[18px] font-semibold">
                {title}
              </h2>
              {subtitle && <p className="text-app-muted mt-0.5 truncate text-[13px]">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('sepayPayment.close')}
              className="text-primary interactive-muted rounded-lg p-1.5"
            >
              <X size={18} />
            </button>
          </header>
        )}

        {phase === 'loading' && (
          <div className="flex flex-col items-center gap-3 px-5 py-16">
            <Loader2 className="text-primary animate-spin" size={32} />
            <p className="text-app-muted text-sm">{t('sepayPayment.loading')}</p>
          </div>
        )}

        {paid && (
          <PaymentSuccess
            hint={success.hint}
            rows={success.rows}
            actionLabel={success.actionLabel}
            onAction={success.onAction}
            onClose={onClose}
          />
        )}

        {phase === 'closed' && (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <span className="soft-danger flex h-20 w-20 items-center justify-center rounded-full">
              <CircleX size={44} strokeWidth={2.2} />
            </span>
            <p className="text-app mt-4 text-lg font-semibold">{closed.message}</p>
            <Button className="mt-6 w-full" onClick={onClose}>
              {closed.actionLabel}
            </Button>
          </div>
        )}

        {!qr && phase === 'qr_expired' && (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <p className="text-app-muted text-sm">{t('sepayPayment.qrExpired')}</p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose}>
                {t('sepayPayment.later')}
              </Button>
              <Button onClick={() => void regenerate()}>{t('sepayPayment.newQr')}</Button>
            </div>
          </div>
        )}

        {qr && (phase === 'waiting' || phase === 'qr_expired') && (
          <>
            <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="flex flex-col items-center">
                <div className="border-app-border relative w-full max-w-[360px] overflow-hidden rounded-xl border bg-white p-2 shadow-sm">
                  <img
                    src={qr.qrImageUrl}
                    alt={t('sepayPayment.qrAlt', { code: qr.paymentCode })}
                    className={`aspect-[540/714] w-full object-contain transition ${
                      phase === 'qr_expired' ? 'opacity-15 blur-[2px]' : ''
                    }`}
                  />
                  {phase === 'qr_expired' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                      <p className="text-app font-semibold">{t('sepayPayment.qrExpiredShort')}</p>
                      <Button
                        className="inline-flex items-center gap-2"
                        onClick={() => void regenerate()}
                      >
                        <RefreshCw size={16} />
                        {t('sepayPayment.newQr')}
                      </Button>
                    </div>
                  )}
                </div>
                {phase === 'waiting' ? (
                  <p className="soft-warning mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium">
                    <Clock3 size={15} />
                    {t('sepayPayment.qrExpiresIn')}
                    <strong className="tabular-nums">{countdown(qrRemaining)}</strong>
                  </p>
                ) : (
                  <p className="soft-danger mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium">
                    <Clock3 size={15} />
                    {t('sepayPayment.qrExpiredShort')}
                  </p>
                )}
                <p className="text-app-muted mt-2 text-center text-[12px]">
                  {t('sepayPayment.scanHint')}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-app-muted text-[13px]">{t('sepayPayment.amount')}</p>
                  <p className="text-primary text-[28px] font-bold leading-tight tabular-nums">
                    {formatVnd(qr.amount)}
                  </p>
                </div>
                <div className="bg-surface-muted rounded-lg px-3 py-2.5">
                  <p className="text-app-muted text-[12px]">{t('sepayPayment.bank')}</p>
                  <p className="text-app text-[15px] font-semibold">{qr.bankCode}</p>
                </div>
                <CopyRow label={t('sepayPayment.account')} value={qr.accountNumber} />
                <div className="bg-surface-muted rounded-lg px-3 py-2.5">
                  <p className="text-app-muted text-[12px]">{t('sepayPayment.holder')}</p>
                  <p className="text-app text-[15px] font-semibold">{qr.accountHolder}</p>
                </div>
                <CopyRow
                  label={t('sepayPayment.amount')}
                  value={String(qr.amount)}
                  display={formatVnd(qr.amount)}
                />
                <CopyRow label={t('sepayPayment.content')} value={qr.transferContent} highlight />
                <p className="text-app-muted flex items-start gap-1.5 text-[12px] leading-5">
                  <Info className="text-primary mt-0.5 shrink-0" size={14} />
                  {t('sepayPayment.contentHint')}
                </p>
              </div>
            </div>

            <footer className="border-app-border bg-surface-muted mx-5 mb-5 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-[13px] leading-5">
                <p className="text-app flex items-center gap-2">
                  <Loader2 className="text-primary shrink-0 animate-spin" size={15} />
                  {t('sepayPayment.waiting')}
                </p>
                {qr.deadline && deadlineLabel && (
                  <p className="text-app-muted pl-[23px]">
                    {deadlineLabel} <strong className="text-app">{date(qr.deadline)}</strong> (
                    {t('sepayPayment.remaining', { time: countdown(deadlineRemaining ?? 0) })})
                  </p>
                )}
              </div>
              <Button variant="secondary" className="shrink-0" onClick={onClose}>
                {t('sepayPayment.later')}
              </Button>
            </footer>
          </>
        )}
      </section>
    </div>
  )
}
