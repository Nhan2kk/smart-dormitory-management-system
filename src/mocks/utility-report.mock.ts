import type { UtilityRoomReading } from '../common/types'

export const UTILITY_BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'] as const
export const UTILITY_FLOORS = [1, 2, 3] as const

export const MOCK_UTILITY_REPORT: UtilityRoomReading[] = Array.from(
  { length: 12 },
  (_, monthIndex) => monthIndex + 1,
).flatMap((month) =>
  UTILITY_BUILDINGS.flatMap((building, buildingIndex) =>
    UTILITY_FLOORS.flatMap((floor) =>
      Array.from({ length: 8 }, (_, roomIndex) => {
        const roomNumber = floor * 100 + roomIndex + 1
        const previousElectricity = 70 + buildingIndex * 12 + floor * 7 + roomIndex * 4 + month * 3
        const electricityUsage = 15 + ((roomIndex * 5 + floor * 3 + month * 2) % 28)
        const previousWater = 18 + buildingIndex * 3 + floor * 2 + roomIndex + month
        const waterUsage = 2 + ((roomIndex + floor + month) % 7)
        const electricityCost = electricityUsage * 3200
        const waterCost = waterUsage * 12000
        const serviceFee = 45000 + floor * 5000

        return {
          id: `${month}-${buildingIndex}-${floor}-${roomIndex}`,
          month,
          year: 2026,
          building,
          floor,
          room: `${String.fromCharCode(65 + buildingIndex)}${roomNumber}`,
          previousElectricity,
          currentElectricity: previousElectricity + electricityUsage,
          previousWater,
          currentWater: previousWater + waterUsage,
          electricityCost,
          waterCost,
          serviceFee,
          paymentStatus: (roomIndex + floor + month + buildingIndex) % 4 === 0 ? 'unpaid' : 'paid',
        }
      }),
    ),
  ),
)
