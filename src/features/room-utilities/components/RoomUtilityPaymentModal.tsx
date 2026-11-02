import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SepayPaymentDialog,
  useSepayPayment,
  type SepayPaymentSource,
} from '../../../common/components/SepayPayment'
import type { RoomUtilityPaymentEvent } from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
export function RoomUtilityPaymentModal({
  billId,
  onClose,
  onPaid,
}: {
  billId: string
  onClose: () => void
  onPaid: () => void
}) {
  const { t } = useTranslation()
  const source = useMemo<SepayPaymentSource>(
    () => ({
      init: () => roomUtilityApi.payment(billId),
      status: () => roomUtilityApi.status(billId),
      destination: '/user/queue/room-utility-payments',
      eventState: (body) => ((body as RoomUtilityPaymentEvent).billId === billId ? 'paid' : null),
    }),
    [billId],
  )
  const payment = useSepayPayment(billId, source, onPaid)
  return (
    <SepayPaymentDialog
      title={t('roomUtility.payment')}
      subtitle={t('roomUtility.title')}
      payment={payment}
      success={{ hint: t('roomUtility.paidHint'), rows: [] }}
      closed={{ message: t('roomUtility.closed'), actionLabel: t('common.close') }}
      onClose={onClose}
    />
  )
}
