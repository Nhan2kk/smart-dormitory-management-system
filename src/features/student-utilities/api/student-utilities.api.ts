import { httpClient } from '../../../common/services/axios'

export type HourlyElectricity = {
  recordedAt: string
  metrics?: {
    startKwh: number
    endKwh: number
    consumptionKwh: number
    avgPowerW: number
    peakPowerW: number
  }
}

export type HourlyWater = {
  recordedAt: string
  metrics?: {
    startM3: number
    endM3: number
    consumptionM3: number
    avgFlowRateLpm: number
    peakFlowRateLpm: number
  }
}

export type StudentMonthlyUsage = {
  roomCode: string
  electricityEstimatedCost: number | null
  waterEstimatedCost: number | null
  electricityPriceStatus: string
  waterPriceStatus: string
  calculationBasis: string
  electricity: HourlyElectricity[]
  water: HourlyWater[]
  /** Mốc bắt đầu xem số đo (giờ nhận phòng hiện tại, làm tròn giờ). Server cũ không trả trường này. */
  visibleFrom?: string | null
  visibleFromSource?: 'CHECK_IN' | 'ROOM_CHECK_IN' | 'RESIDENCY_RECORD' | null
  residencyStatus?: 'CHECKED_IN' | 'NOT_CHECKED_IN'
}

export const studentUtilitiesApi = {
  getMonth(month: string) {
    return httpClient<StudentMonthlyUsage>('/student/utilities', {
      method: 'POST',
      body: JSON.stringify({ month }),
    })
  },
}
