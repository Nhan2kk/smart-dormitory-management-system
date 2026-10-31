import type { BuildingRecord, FloorRecord, RoomRecord } from '../../../common/types'
import type { DormBed, DormBuilding, DormFloor, DormRoom } from '../../../common/types'

export function mapBuilding(building: BuildingRecord): DormBuilding {
  return {
    id: building.id,
    name: building.name,
    area: '',
    floors: building.floors,
    status: building.status,
    gender:
      building.gender ??
      (building.genderSummary === 'male' || building.genderSummary === 'female'
        ? building.genderSummary
        : null),
  }
}

function extractFloorNumber(value: string): number | null {
  const match = value.match(/\d+/)
  return match ? Number.parseInt(match[0], 10) : null
}

export function mapFloor(floor: FloorRecord): DormFloor {
  const floorNumber = extractFloorNumber(floor.symbol) ?? extractFloorNumber(floor.name) ?? 0
  return {
    id: floor.id,
    buildingId: floor.buildingId,
    name: floor.name,
    floorNumber,
    totalRooms: floor.rooms,
    availableRooms: floor.rooms,
  }
}

export function roomStatus(beds: DormBed[]): 'available' | 'full' | 'maintenance' {
  if (beds.length > 0 && beds.every((bed) => bed.status === 'maintenance')) return 'maintenance'
  return beds.some((bed) => bed.status === 'available') ? 'available' : 'full'
}

export function mapRoom(room: RoomRecord): DormRoom {
  const beds: DormBed[] = room.beds.map((bed, index) => ({
    id: bed.id,
    code: bed.code,
    label: `Giường ${bed.code}`,
    status: bed.status,
    ...(room.hasBunkBeds ? { bunkLevel: (index % 2 === 0 ? 1 : 2) as 1 | 2 } : {}),
    ...(bed.studentName ? { studentName: bed.studentName } : {}),
  }))
  return {
    id: room.id,
    code: room.code,
    roomTypeName: room.roomTypeName,
    buildingId: room.buildingId,
    floorId: room.floorId,
    capacity: room.capacity,
    occupants: room.occupants,
    hasBunkBeds: Boolean(room.hasBunkBeds),
    pricePerMonth: room.price,
    status: room.status === 'maintenance' ? 'maintenance' : roomStatus(beds),
    beds,
  }
}

/** So sánh tự nhiên: A < B, "Tầng 2" < "Tầng 10", "A102" < "A110". */
const naturalCompare = (a: string, b: string) =>
  a.localeCompare(b, 'vi', { numeric: true, sensitivity: 'base' })

export function sortBuildings(buildings: DormBuilding[]): DormBuilding[] {
  return [...buildings].sort((a, b) => naturalCompare(a.name, b.name))
}

export function sortFloors(floors: DormFloor[]): DormFloor[] {
  return [...floors].sort((a, b) => a.floorNumber - b.floorNumber || naturalCompare(a.name, b.name))
}

export function sortRooms(rooms: DormRoom[]): DormRoom[] {
  return [...rooms].sort((a, b) => naturalCompare(a.code, b.code))
}
