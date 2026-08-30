export interface BuildingRecord {
  id: string
  name: string
  floors: number
  rooms: number
  occupiedRooms: number
  occupancyRate: number
  status: 'active' | 'inactive'
  baseRoomPrice: number
}

export interface FloorRecord {
  id: string
  name: string
  symbol: string
  buildingId: string
  buildingName: string
  rooms: number
  beds: number
  occupancyRate: number
  status: 'active' | 'empty' | 'maintenance' | 'disabled'
  template: string
  baseRoomPrice: number
}
