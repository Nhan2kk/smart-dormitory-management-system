import type { UtilityManagementMonthlyTrend, UtilityManagementRoom } from '../common/types'

export const UTILITY_MANAGEMENT_BUILDINGS = ['A', 'B', 'C', 'D', 'E', 'F'] as const

export const MOCK_UTILITY_MANAGEMENT_ROOMS: UtilityManagementRoom[] =
  UTILITY_MANAGEMENT_BUILDINGS.flatMap((building, buildingIndex) =>
    Array.from({ length: 60 }, (_, roomIndex) => {
      const floor = Math.floor(roomIndex / 20) + 1
      const roomNumber = floor * 100 + (roomIndex % 20) + 1
      const electricityKwh = 82 + ((roomIndex * 17 + buildingIndex * 31) % 215)
      const waterM3 = Number((6.2 + ((roomIndex * 13 + buildingIndex * 7) % 128) / 10).toFixed(1))
      return {
        id: `utility-${building}-${roomNumber}`,
        room: `${building}${roomNumber}`,
        building,
        occupants: 2 + ((roomIndex + buildingIndex) % 3),
        electricityKwh,
        waterM3,
        electricityCost: electricityKwh * 2300,
        waterCost: Math.round(waterM3 * 5000),
        status: electricityKwh >= 245 || waterM3 >= 17 ? 'high' : 'normal',
      }
    }),
  )

export const MOCK_UTILITY_MANAGEMENT_TRENDS: UtilityManagementMonthlyTrend[] = [
  { month: 4, electricityKwh: 14_200, waterM3: 1190 },
  { month: 5, electricityKwh: 13_560, waterM3: 1168 },
  { month: 6, electricityKwh: 16_230, waterM3: 1312 },
  { month: 7, electricityKwh: 15_420, waterM3: 1275 },
  { month: 8, electricityKwh: 13_890, waterM3: 1218 },
  { month: 9, electricityKwh: 12_458, waterM3: 1245 },
]

export const MOCK_UTILITY_OCCUPANCY = {
  occupiedRooms: 342,
  totalRooms: 360,
} as const
