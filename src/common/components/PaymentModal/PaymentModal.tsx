import { Clock3, Landmark, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudentDebt, StudentPaymentAccount } from '../../types'

type PaymentModalProps = {
  debt: StudentDebt
  account: StudentPaymentAccount
  title?: string
  onClose: () => void
  onConfirm: () => void
}

const QR_SIZE = 25
const QR_DURATION_SECONDS = 14 * 60 + 52

function isFinderCell(row: number, column: number, startRow: number, startColumn: number) {
  const localRow = row - startRow
  const localColumn = column - startColumn
  if (localRow < 0 || localRow > 6 || localColumn < 0 || localColumn > 6) return false
  const outerRing = localRow === 0 || localRow === 6 || localColumn === 0 || localColumn === 6
  const innerSquare = localRow >= 2 && localRow <= 4 && localColumn >= 2 && localColumn <= 4
  return outerRing || innerSquare
}

function createQrPattern(seed: string) {
  const seedValue = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0)
  return Array.from({ length: QR_SIZE * QR_SIZE }, (_, index) => {
    const row = Math.floor(index / QR_SIZE)
    const column = index % QR_SIZE
    const finder =
      isFinderCell(row, column, 1, 1) ||
      isFinderCell(row, column, 1, QR_SIZE - 8) ||
      isFinderCell(row, column, QR_SIZE - 8, 1)
    if (finder) return true

    const reserved =
      (row <= 8 && column <= 8) ||
      (row <= 8 && column >= QR_SIZE - 9) ||
      (row >= QR_SIZE - 9 && column <= 8)
    if (reserved) return false
    return (row * 17 + column * 11 + row * column + seedValue) % 7 < 3
  })
}

export function PaymentModal({ debt, account, title, onClose, onConfirm }: PaymentModalProps) {
  const { t, i18n } = useTranslation()
  const [remainingSeconds, setRemainingSeconds] = useState(QR_DURATION_SECONDS)
  const [year, month] = debt.period.split('-')
  const roomCode = debt.room.split(' · ')[0]
  const periodLabel = t('studentDebts.periodValue', { month, year })
  const paymentContent = t('studentDebts.paymentModal.transferValue', {
    room: roomCode,
    month,
    year,
  })
  const qrPattern = createQrPattern(`${debt.id}-${debt.amount}-${paymentContent}`)
  const amount =
    new Intl.NumberFormat(i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN').format(debt.amount) +
    ` ${t('studentDebts.currency')}`

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const countdown = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(
    remainingSeconds % 60,
  ).padStart(2, '0')}`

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
        aria-labelledby="student-payment-title"
        className="border-app-border bg-surface app-scrollbar max-h-[calc(100vh-32px)] w-full max-w-[680px] overflow-y-auto rounded-xl border shadow-xl"
      >
        <header className="border-app-border flex items-center justify-between gap-3 border-b px-5 py-4">
          <h2 id="student-payment-title" className="text-app text-[22px] font-semibold">
            {title ??
              t('studentDebts.paymentModal.title', {
                type: t(`studentDebts.chargeType.${debt.chargeType}`),
                period: periodLabel,
              })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-primary interactive-muted rounded-lg p-1.5"
          >
            <X size={18} />
          </button>
        </header>

        <div className="grid gap-0 p-5 sm:grid-cols-2">
          <div className="border-app-border space-y-4 sm:border-r sm:pr-5">
            <div>
              <p className="text-app-muted text-[13px]">{t('studentDebts.paymentModal.amount')}</p>
              <p className="text-danger mt-1 text-sm font-semibold">{amount}</p>
            </div>
            <div>
              <p className="text-app-muted text-[13px]">
                {t('studentDebts.paymentModal.transferContent')}
              </p>
              <p className="text-app mt-1 break-words text-[13px] font-semibold">
                {paymentContent}
              </p>
            </div>
            <dl className="space-y-3">
              <div>
                <dt className="text-app-muted text-[13px]">
                  {t('studentDebts.paymentModal.bank')}
                </dt>
                <dd className="text-app mt-0.5 font-semibold">{account.bankName}</dd>
              </div>
              <div>
                <dt className="text-app-muted text-[13px]">
                  {t('studentDebts.paymentModal.accountNumber')}
                </dt>
                <dd className="text-app mt-0.5 font-semibold">{account.accountNumber}</dd>
              </div>
              <div>
                <dt className="text-app-muted text-[13px]">
                  {t('studentDebts.paymentModal.accountHolder')}
                </dt>
                <dd className="text-app mt-0.5 font-semibold">{account.accountHolder}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 flex flex-col items-center sm:mt-0 sm:pl-5">
            <p className="text-app text-[13px] font-semibold">
              {t('studentDebts.paymentModal.scanQr')}
            </p>
            <div className="border-app-border bg-surface relative mt-3 h-52 w-52 rounded-lg border p-3 shadow-sm">
              <div className="grid h-full w-full grid-cols-[repeat(25,minmax(0,1fr))] gap-[1px]">
                {qrPattern.map((filled, index) => (
                  <span key={index} className={filled ? 'bg-primary' : 'bg-surface'} />
                ))}
              </div>
              <span className="bg-surface text-primary border-app-border absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded border shadow-sm">
                <Landmark size={19} />
              </span>
            </div>
            <p className="text-app-muted mt-3 flex items-center gap-1.5 text-[13px]">
              {t('studentDebts.paymentModal.qrExpires')}
              <Clock3 className="text-danger" size={14} />
              <strong className="text-danger tabular-nums">{countdown}</strong>
            </p>
          </div>
        </div>

        <footer className="border-app-border bg-surface-muted mx-5 mb-5 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-app-muted flex items-start gap-2 text-[13px] leading-5">
            <Clock3 className="text-warning mt-0.5 shrink-0" size={16} />
            {t('studentDebts.paymentModal.autoUpdate')}
          </p>
          <button
            type="button"
            onClick={onConfirm}
            className="border-primary text-primary hover:bg-surface inline-flex shrink-0 items-center justify-center rounded-lg border px-4 py-2 font-semibold"
          >
            {t('studentDebts.paymentModal.confirm')}
          </button>
        </footer>
      </section>
    </div>
  )
}
