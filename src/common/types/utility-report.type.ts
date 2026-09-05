export type UtilityPaymentStatus = 'paid' | 'unpaid'

export interface UtilityRoomReading {
  id: string
  month: number
  year: number
  building: string
  floor: number
  room: string
  previousElectricity: number
  currentElectricity: number
  previousWater: number
  currentWater: number
  electricityCost: number
  waterCost: number
  serviceFee: number
  paymentStatus: UtilityPaymentStatus
}
