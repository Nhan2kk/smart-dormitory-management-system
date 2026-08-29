import type { BuildingRecord } from '../types/building.type'

export const MOCK_BUILDINGS: BuildingRecord[] = [
  {
    id: 'A',
    name: 'Tòa A',
    floors: 6,
    rooms: 36,
    occupiedRooms: 31,
    occupancyRate: 86.1,
    status: 'active',
  },
  {
    id: 'B',
    name: 'Tòa B',
    floors: 5,
    rooms: 30,
    occupiedRooms: 22,
    occupancyRate: 73.3,
    status: 'active',
  },
  {
    id: 'C',
    name: 'Tòa C',
    floors: 6,
    rooms: 36,
    occupiedRooms: 25,
    occupancyRate: 69.4,
    status: 'active',
  },
  {
    id: 'D',
    name: 'Tòa D',
    floors: 6,
    rooms: 36,
    occupiedRooms: 29,
    occupancyRate: 80.6,
    status: 'active',
  },
  {
    id: 'E',
    name: 'Tòa E',
    floors: 5,
    rooms: 18,
    occupiedRooms: 12,
    occupancyRate: 66.7,
    status: 'active',
  },
]
