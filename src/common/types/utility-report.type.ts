export type UtilityPaymentStatus = 'paid' | 'unpaid' | 'overdue'

/** Một kỳ hóa đơn điện nước của phòng, xếp vào tháng của mốc chốt cuối kỳ. */
export interface UtilityRoomReading {
  id: string
  roomId: string
  month: number
  year: number
  building: string
  floor: string
  room: string
  /** Chỉ số công tơ đầu/cuối kỳ; null với hóa đơn quyết toán không phát sinh tiêu thụ. */
  previousElectricity: number | null
  currentElectricity: number | null
  previousWater: number | null
  currentWater: number | null
  electricityKwh: number
  waterM3: number
  /** Điện tiêu thụ ở kỳ liền trước của phòng; null khi chưa có kỳ trước. */
  previousPeriodElectricityKwh: number | null
  electricityCost: number
  waterCost: number
  serviceFee: number
  amount: number
  paymentStatus: UtilityPaymentStatus
  finalSettlement: boolean
}

export interface UtilityReportData {
  year: number
  availableYears: number[]
  rows: UtilityRoomReading[]
}
