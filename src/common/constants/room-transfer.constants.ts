import type { RoomTransferFormDraft } from '../types'

export const ROOM_TRANSFER_OPTIONS = {
  buildings: ['Tòa A', 'Tòa B', 'Tòa C'],
  rooms: ['A201', 'B205', 'C301'],
  beds: ['Giường 01', 'Giường 02', 'Giường 03'],
} as const

export const EMPTY_ROOM_TRANSFER_DRAFT: RoomTransferFormDraft = {
  desiredBuilding: ROOM_TRANSFER_OPTIONS.buildings[1],
  desiredRoom: ROOM_TRANSFER_OPTIONS.rooms[1],
  desiredBed: ROOM_TRANSFER_OPTIONS.beds[1],
  description: '',
}
