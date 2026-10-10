import { CircleCheck } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useRegistrationPayment } from '../hooks/useRegistrationPayment'

const date = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)
const countdown = (ms: number) => {
  const total = Math.floor(ms / 1000)
  const pad = (value: number) => value.toString().padStart(2, '0')
  const clock = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
  return total >= 3600 ? `${pad(Math.floor(total / 3600))}:${clock}` : clock
}

export function RegistrationPaymentModal({
  registrationId,
  room,
  bed,
  onClose,
  onPaid,
}: {
  registrationId: string
  room?: string
  bed?: string
  onClose: () => void
  onPaid: () => void
}) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { qr, phase, regenerate, qrRemaining, holdRemaining } = useRegistrationPayment(
    registrationId,
    onPaid,
  )
  const copy = (value: string) => void navigator.clipboard.writeText(value)
  const title =
    phase === 'paid' ? t('dormRegistration.payment.success') : t('dormRegistration.payment.title')

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className={`text-xl font-bold ${phase === 'paid' ? 'text-green-700' : ''}`}>
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('dormRegistration.payment.close')}>
            ✕
          </button>
        </div>
        {phase === 'loading' && <p>{t('dormRegistration.payment.loading')}</p>}
        {phase === 'paid' && (
          <div className="flex flex-col items-center space-y-4 text-center">
            <CircleCheck className="h-20 w-20 text-green-600" aria-hidden="true" />
            <p className="text-2xl font-bold text-green-700">
              {t('dormRegistration.payment.success')}
            </p>
            <p>{t('dormRegistration.payment.successBody', { room, bed })}</p>
            <button
              type="button"
              className="rounded-lg bg-green-700 px-5 py-3 text-white"
              onClick={() => navigate(ROUTE_PATHS.studentCheckIn)}
            >
              {t('dormRegistration.payment.checkIn')}
            </button>
          </div>
        )}
        {phase === 'hold_expired' && (
          <div className="space-y-3">
            <p>{t('dormRegistration.payment.holdExpired')}</p>
            <button type="button" onClick={onClose}>
              {t('dormRegistration.payment.registerAgain')}
            </button>
          </div>
        )}
        {!qr && phase === 'qr_expired' && (
          <div className="space-y-3">
            <p>{t('dormRegistration.payment.qrExpired')}</p>
            <button type="button" onClick={() => void regenerate()}>
              {t('dormRegistration.payment.newQr')}
            </button>
            <button type="button" onClick={onClose}>
              {t('dormRegistration.payment.later')}
            </button>
          </div>
        )}
        {qr && (phase === 'waiting' || phase === 'qr_expired') && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <img
                src={qr.qrImageUrl}
                alt={t('dormRegistration.payment.qrAlt', { code: qr.paymentCode })}
                className={`h-64 w-64 object-contain ${phase === 'qr_expired' ? 'opacity-30' : ''}`}
              />
            </div>
            {phase === 'waiting' ? (
              <p className="text-center font-semibold">
                {t('dormRegistration.payment.qrRemaining', { time: countdown(qrRemaining) })}
              </p>
            ) : (
              <p className="text-center font-semibold text-amber-700">
                {t('dormRegistration.payment.qrExpired')}
              </p>
            )}
            <p className="text-center text-sm">
              {t('dormRegistration.payment.holdUntil', {
                date: date(qr.paymentDeadline),
                time: countdown(holdRemaining),
              })}
            </p>
            <dl className="space-y-2 rounded-lg bg-slate-50 p-4">
              <div>
                <dt>{t('dormRegistration.payment.bank')}</dt>
                <dd className="font-semibold">{qr.bankCode}</dd>
              </div>
              <div>
                <dt>{t('dormRegistration.payment.account')}</dt>
                <dd className="font-semibold">
                  {qr.accountNumber}{' '}
                  <button type="button" onClick={() => copy(qr.accountNumber)}>
                    {t('dormRegistration.payment.copy')}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{t('dormRegistration.payment.holder')}</dt>
                <dd className="font-semibold">{qr.accountHolder}</dd>
              </div>
              <div>
                <dt>{t('dormRegistration.payment.amount')}</dt>
                <dd className="font-semibold">
                  {money(qr.amount)}{' '}
                  <button type="button" onClick={() => copy(String(qr.amount))}>
                    {t('dormRegistration.payment.copy')}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{t('dormRegistration.payment.content')}</dt>
                <dd className="font-semibold">
                  {qr.transferContent}{' '}
                  <button type="button" onClick={() => copy(qr.transferContent)}>
                    {t('dormRegistration.payment.copy')}
                  </button>
                </dd>
              </div>
            </dl>
            {phase === 'qr_expired' && (
              <button
                type="button"
                className="rounded-lg bg-blue-700 px-5 py-3 text-white"
                onClick={() => void regenerate()}
              >
                {t('dormRegistration.payment.newQr')}
              </button>
            )}
            <button type="button" className="ml-3" onClick={onClose}>
              {t('dormRegistration.payment.later')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
