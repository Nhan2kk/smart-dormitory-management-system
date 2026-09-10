import type { BuildingRecord, FloorRecord, RoomRecord } from '../../../common/types'
import type { DormBed, DormBuilding, DormFloor, DormRoom } from '../../../common/types'

export function mapBuilding(building: BuildingRecord): DormBuilding {
  return {
    id: building.id,
    name: building.name,
    area: '',
    floors: building.floors,
    status: building.status,
  }
}

export function mapFloor(floor: FloorRecord): DormFloor {
  const parsedNumber = Number.parseInt(floor.symbol || floor.name, 10)
  return {
    id: floor.id,
    buildingId: floor.buildingId,
    name: floor.name,
    floorNumber: Number.isNaN(parsedNumber) ? 0 : parsedNumber,
    totalRooms: floor.rooms,
    availableRooms: floor.rooms,
  }
}

function roomStatus(beds: DormBed[]): 'available' | 'full' | 'maintenance' {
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
    buildingId: room.buildingId,
    floorId: room.floorId,
    capacity: room.capacity,
    occupants: room.occupants,
    hasBunkBeds: Boolean(room.hasBunkBeds),
    pricePerMonth: room.price,
    status: roomStatus(beds),
    beds,
  }
}
