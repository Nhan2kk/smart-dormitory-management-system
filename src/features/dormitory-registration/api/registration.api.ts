import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type { PaymentQr, PaymentStatus } from '../../../common/types/registration-payment.type'
import type { PricingPeriod, RegistrationRecord, StudentCampaignState } from '../../../common/types'
import type { BedAvailabilitySnapshot, BedHold } from '../types/bed-availability.type'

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

  async getAvailability(): Promise<BedAvailabilitySnapshot> {
    return httpClient<BedAvailabilitySnapshot>('/student/registrations/availability', {
      method: 'POST',
    })
  },

  /** `renew`: tự gia hạn lượt đang giữ; lượt đã quá thời gian tối đa thì server báo BED_HOLD_EXPIRED. */
  async holdBed(bedId: string, renew = false): Promise<BedHold> {
    return httpClient<BedHold>('/student/registrations/bed-holds', {
      method: 'POST',
      body: JSON.stringify({ bedId, renew }),
    })
  },

  async releaseBedHold(): Promise<void> {
    return httpClient<void>('/student/registrations/bed-holds/release', { method: 'POST' })
  },
}
