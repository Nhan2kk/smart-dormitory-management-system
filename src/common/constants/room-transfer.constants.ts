import type { RoomTransferFormDraft } from '../types'

export const EMPTY_ROOM_TRANSFER_DRAFT: RoomTransferFormDraft = {
  desiredBuildingId: '',
  desiredFloorId: '',
  desiredRoomId: '',
  desiredBedId: '',
  description: '',
  attachmentIds: [],
  preferredInspectionDate: '',
  priceDifferenceAcknowledged: false,
  priceDifferenceRequired: false,
}
