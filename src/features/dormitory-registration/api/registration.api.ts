import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import type { PaymentQr, PaymentStatus } from '../../../common/types/registration-payment.type'
import type {
  PricingPeriod,
  RegistrationPricePreview,
  RegistrationRecord,
  StudentCampaignState,
} from '../../../common/types'
import type { BedAvailabilitySnapshot, BedHold } from '../types/bed-availability.type'

export interface RegistrationCreateBody {
  campaignId: string
  buildingId: string
  floorId: string
  roomId: string
  bedId: string
  /** Chỉ dùng cho đợt cũ; đợt theo kỳ lưu trú bỏ trống. */
  pricingPeriod?: PricingPeriod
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
      // Chưa có đơn: BE trả 200 body rỗng; vẫn nhận 404 của bản BE cũ.
      const record = await httpClient<RegistrationRecord | ''>('/student/registrations/mine', {
        method: 'POST',
      })
      return record || null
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
    return httpClient<RegistrationRecord>('/student/registrations/detail', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  /** `campaignId`: đợt theo kỳ lưu trú trả thêm giường đặt trước được. */
  async getAvailability(campaignId?: string | null): Promise<BedAvailabilitySnapshot> {
    return httpClient<BedAvailabilitySnapshot>('/student/registrations/availability', {
      method: 'POST',
      body: JSON.stringify({ campaignId: campaignId ?? null }),
    })
  },

  /** `renew`: tự gia hạn lượt đang giữ; lượt đã quá thời gian tối đa thì server báo BED_HOLD_EXPIRED. */
  async holdBed(bedId: string, renew = false, campaignId?: string | null): Promise<BedHold> {
    return httpClient<BedHold>('/student/registrations/bed-holds', {
      method: 'POST',
      body: JSON.stringify({ bedId, renew, campaignId: campaignId ?? null }),
    })
  },

  /** Kỳ lưu trú, số tháng phải đóng, cách tính và số tiền trước khi gửi đăng ký (không lưu). */
  async pricePreview(campaignId: string, roomId: string): Promise<RegistrationPricePreview> {
    return httpClient<RegistrationPricePreview>('/student/registrations/price-preview', {
      method: 'POST',
      body: JSON.stringify({ campaignId, roomId }),
    })
  },

  async releaseBedHold(): Promise<void> {
    return httpClient<void>('/student/registrations/bed-holds/release', { method: 'POST' })
  },
}
