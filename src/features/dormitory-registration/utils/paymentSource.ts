import type { SepayPaymentSource } from '../../../common/components/SepayPayment'
import type {
  PaymentQr,
  PaymentStatus,
  RegistrationPaymentEvent,
} from '../../../common/types/registration-payment.type'

const CLOSED_STATUSES = ['EXPIRED', 'CANCELLED']

type RegistrationPaymentApi = {
  initPayment: (id: string) => Promise<PaymentQr>
  getPaymentStatus: (id: string) => Promise<PaymentStatus>
}

/** Nguồn thanh toán QR của một đơn đăng ký; `api` là API của sinh viên hoặc của nhân viên thu tại quầy. */
export function registrationPaymentSource(
  registrationId: string,
  api: RegistrationPaymentApi,
): SepayPaymentSource {
  return {
    init: async () => {
      const qr = await api.initPayment(registrationId)
      return { ...qr, deadline: qr.paymentDeadline }
    },
    status: async () => {
      const status = await api.getPaymentStatus(registrationId)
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
  }
}
