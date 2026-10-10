import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SepayPaymentDialog,
  formatVnd,
  useSepayPayment,
  type SepayPaymentSource,
} from '../../../common/components/SepayPayment'
import type { BillPaymentEvent } from '../../../common/types'
import { billApi } from '../api/bill.api'

/** Thanh toán một hoá đơn phát sinh bằng QR SePay (mỗi mã hiệu lực 15 phút, hoá đơn không có hạn giữ chỗ). */
export function BillPaymentModal({
  billId,
  title,
  onClose,
  onPaid,
}: {
  billId: string
  title: string
  onClose: () => void
  onPaid: () => void
}) {
  const { t } = useTranslation()
  const source = useMemo<SepayPaymentSource>(
    () => ({
      init: () => billApi.initPayment(billId),
      status: async () => {
        const status = await billApi.getPaymentStatus(billId)
        return {
          state:
            status.billStatus === 'PAID'
              ? 'paid'
              : status.billStatus === 'CANCELLED'
                ? 'closed'
                : 'open',
          qrExpiresAt: status.qrExpiresAt,
          serverTime: status.serverTime,
        }
      },
      destination: '/user/queue/bill-payments',
      eventState: (body) => ((body as BillPaymentEvent).billId === billId ? 'paid' : null),
    }),
    [billId],
  )
  const payment = useSepayPayment(billId, source, onPaid)

  return (
    <SepayPaymentDialog
      title={t('bills.payment.title')}
      subtitle={title}
      payment={payment}
      success={{
        hint: t('bills.payment.successHint'),
        rows: [
          { label: t('bills.payment.billLabel'), value: title },
          ...(payment.qr
            ? [
                { label: t('sepayPayment.amount'), value: formatVnd(payment.qr.amount) },
                { label: t('sepayPayment.paidCode'), value: payment.qr.paymentCode },
              ]
            : []),
        ],
      }}
      closed={{ message: t('bills.payment.closed'), actionLabel: t('sepayPayment.close') }}
      onClose={onClose}
    />
  )
}
