import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import {
  SepayPaymentDialog,
  formatVnd,
  useSepayPayment,
  type SepayPaymentSource,
} from '../../../common/components/SepayPayment'
import type { RegistrationPaymentEvent } from '../../../common/types/registration-payment.type'
import { registrationApi } from '../api/registration.api'

const CLOSED_STATUSES = ['EXPIRED', 'CANCELLED', 'REJECTED']

/** Thanh toán phí đăng ký KTX: QR 15 phút trong thời gian giữ chỗ 24 giờ. */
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
  const source = useMemo<SepayPaymentSource>(
    () => ({
      init: async () => {
        const qr = await registrationApi.initPayment(registrationId)
        return { ...qr, deadline: qr.paymentDeadline }
      },
      status: async () => {
        const status = await registrationApi.getPaymentStatus(registrationId)
        return {
          state:
            status.registrationStatus === 'APPROVED'
              ? 'paid'
              : CLOSED_STATUSES.includes(status.registrationStatus)
                ? 'closed'
                : 'open',
          qrExpiresAt: status.qrExpiresAt,
          serverTime: status.serverTime,
        }
      },
      destination: '/user/queue/registration-payments',
      eventState: (body) => {
        const event = body as RegistrationPaymentEvent
        if (event.registrationId !== registrationId) return null
        return event.status === 'PAID' ? 'paid' : 'closed'
      },
    }),
    [registrationId],
  )
  const payment = useSepayPayment(registrationId, source, onPaid)
  const rows = [
    room && { label: t('dormRegistration.payment.roomLabel'), value: room },
    bed && { label: t('dormRegistration.payment.bedLabel'), value: bed },
    payment.qr && { label: t('sepayPayment.amount'), value: formatVnd(payment.qr.amount) },
    payment.qr && { label: t('sepayPayment.paidCode'), value: payment.qr.paymentCode },
  ].filter((row): row is { label: string; value: string } => Boolean(row))

  return (
    <SepayPaymentDialog
      title={t('dormRegistration.payment.title')}
      subtitle={room && bed ? t('dormRegistration.payment.subtitle', { room, bed }) : undefined}
      payment={payment}
      deadlineLabel={t('dormRegistration.payment.holdLabel')}
      success={{
        hint: t('dormRegistration.payment.successHint'),
        rows,
        actionLabel: t('dormRegistration.payment.checkIn'),
        onAction: () => navigate(ROUTE_PATHS.studentCheckIn),
      }}
      closed={{
        message: t('dormRegistration.payment.holdExpired'),
        actionLabel: t('dormRegistration.payment.registerAgain'),
      }}
      onClose={onClose}
    />
  )
}
