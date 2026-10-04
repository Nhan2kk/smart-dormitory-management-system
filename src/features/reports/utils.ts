import type { UtilityRoomReading } from '../../common/types'

export const electricityUsage = (row: UtilityRoomReading) =>
  row.currentElectricity - row.previousElectricity
export const waterUsage = (row: UtilityRoomReading) => row.currentWater - row.previousWater
export const totalCost = (row: UtilityRoomReading) =>
  row.electricityCost + row.waterCost + row.serviceFee
