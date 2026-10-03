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
}

export const studentUtilitiesApi = {
  getMonth(month: string) {
    return httpClient<StudentMonthlyUsage>('/student/utilities', {
      method: 'POST',
      body: JSON.stringify({ month }),
    })
  },
}
