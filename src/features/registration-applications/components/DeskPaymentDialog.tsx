import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SepayPaymentDialog,
  formatVnd,
  useSepayPayment,
} from '../../../common/components/SepayPayment'
import { registrationPaymentSource } from '../../dormitory-registration/utils/paymentSource'
import { deskRegistrationApi } from '../api/desk-registration.api'

/** Đơn đang thu tiền tại quầy. */
export type DeskPayment = { registrationId: string; room: string; bed: string }

/** Nhân viên mở mã QR của đơn để sinh viên quét và thanh toán tại quầy. */
export function DeskPaymentDialog({
  payment: { registrationId, room, bed },
  onClose,
  onPaid,
}: {
  payment: DeskPayment
  onClose: () => void
  onPaid: () => void
}) {
  const { t } = useTranslation()
  const source = useMemo(
    () => registrationPaymentSource(registrationId, deskRegistrationApi),
    [registrationId],
  )
  const payment = useSepayPayment(registrationId, source, onPaid)

  return (
    <SepayPaymentDialog
      title={t('dormRegistration.payment.title')}
      subtitle={t('dormRegistration.payment.subtitle', { room, bed })}
      payment={payment}
      deadlineLabel={t('dormRegistration.payment.holdLabel')}
      success={{
        hint: t('registrationApplications.desk.paidHint'),
        rows: [
          { label: t('dormRegistration.payment.roomLabel'), value: room },
          { label: t('dormRegistration.payment.bedLabel'), value: bed },
          ...(payment.qr
            ? [{ label: t('sepayPayment.amount'), value: formatVnd(payment.qr.amount) }]
            : []),
        ],
      }}
      closed={{
        message: t('dormRegistration.payment.holdExpired'),
        actionLabel: t('common.close'),
      }}
      onClose={onClose}
    />
  )
}
