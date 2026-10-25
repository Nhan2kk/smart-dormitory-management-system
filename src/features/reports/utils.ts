import type { UtilityRoomReading } from '../../common/types'

export const electricityUsage = (row: UtilityRoomReading) => row.electricityKwh
export const waterUsage = (row: UtilityRoomReading) => row.waterM3
export const totalCost = (row: UtilityRoomReading) => row.amount

/** Phần trăm thay đổi điện tiêu thụ so với kỳ liền trước của phòng; null khi không so sánh được. */
export const electricityChange = (row: UtilityRoomReading) => {
  const previous = row.previousPeriodElectricityKwh
  if (previous === null || previous === 0) return null
  return Number((((row.electricityKwh - previous) / previous) * 100).toFixed(1))
}
