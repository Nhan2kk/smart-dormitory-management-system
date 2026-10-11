import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type { PaymentQr, PaymentStatus } from '../../../common/types/registration-payment.type'
import type { PricingPeriod, RegistrationRecord, StudentCampaignState } from '../../../common/types'

export interface RegistrationCreateBody {
  campaignId: string
  buildingId: string
  floorId: string
  roomId: string
  bedId: string
  pricingPeriod: PricingPeriod
}

export const registrationApi = {
  async getCurrentCampaign(): Promise<StudentCampaignState> {
    return httpClient<StudentCampaignState>('/student/registration-campaigns/current', {
      method: 'POST',
    })
  },

  async create(body: RegistrationCreateBody): Promise<RegistrationRecord> {
    return httpClient<RegistrationRecord>('/student/registrations', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async getMine(): Promise<RegistrationRecord | null> {
    try {
      return await httpClient<RegistrationRecord>('/student/registrations')
    } catch (error) {
      if (isNotFoundError(error)) return null
      throw error
    }
  },

  async initPayment(id: string): Promise<PaymentQr> {
    return httpClient<PaymentQr>(`/student/registrations/${encodeURIComponent(id)}/payment-init`, {
      method: 'POST',
    })
  },

  async getPaymentStatus(id: string): Promise<PaymentStatus> {
    return httpClient<PaymentStatus>(
      `/student/registrations/${encodeURIComponent(id)}/payment-status`,
      {
        method: 'POST',
      },
    )
  },

  async cancel(id: string): Promise<RegistrationRecord> {
    return httpClient<RegistrationRecord>(`/student/registrations/${id}/cancellation`, {
      method: 'POST',
    })
  },

  async getById(id: string): Promise<RegistrationRecord> {
    return httpClient<RegistrationRecord>(`/student/registrations/${id}`)
  },
}
