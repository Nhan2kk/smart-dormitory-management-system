import { httpClient } from '../../../common/services/axios'
import type { DeskCampaign, DeskRoomOptions, RegistrationRecord } from '../../../common/types'
import type { PaymentQr, PaymentStatus } from '../../../common/types/registration-payment.type'

const PATH = '/management/registrations/desk'

const post = <T>(path: string, body?: object) =>
  httpClient<T>(`${PATH}${path}`, {
    method: 'POST',
    ...(body && { body: JSON.stringify(body) }),
  })

/** Nhân viên đăng ký hộ sinh viên khi đợt đăng ký đã đóng. */
export const deskRegistrationApi = {
  campaigns: () => post<DeskCampaign[]>('/campaigns'),

  /** Sinh viên theo mã và các phòng còn giường; không đủ điều kiện đăng ký thì báo lỗi. */
  rooms: (studentCode: string, campaignId: string) =>
    post<DeskRoomOptions>('/rooms', { studentCode, campaignId }),

  register: (body: { studentCode: string; campaignId: string; bedId: string }) =>
    post<RegistrationRecord>('', body),

  initPayment: (id: string) => post<PaymentQr>(`/${encodeURIComponent(id)}/payment-init`),

  getPaymentStatus: (id: string) =>
    post<PaymentStatus>(`/${encodeURIComponent(id)}/payment-status`),
}
