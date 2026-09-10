export type RoomTransferRequestStatus = 'pending' | 'approved' | 'rejected'

export type RoomTransferLocation = {
  buildingId?: string | null
  building: string
  floorId?: string | null
  floor: string
  roomId?: string | null
  room: string
  bedId?: string | null
  bed: string
}

export type RoomTransferAttachment = {
  id: string
  name: string
  size: string
  kind: 'document' | 'image'
  url?: string
}

export type RoomTransferHistoryItem = {
  id: string
  labelKey: string
  occurredAt?: string
  state: 'completed' | 'current'
}

export type RoomTransferRequest = {
  id: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  submittedAt: string
  status: RoomTransferRequestStatus
  currentLocation: RoomTransferLocation
  desiredLocation: RoomTransferLocation
  reason: string
  attachments: RoomTransferAttachment[]
  history: RoomTransferHistoryItem[]
  originCheckInId?: string | null
}

export type RoomTransferPlace = {
  building: string
  room: string
  bed: string
}

export type RoomTransferFormDraft = {
  desiredBuildingId: string
  desiredFloorId: string
  desiredRoomId: string
  desiredBedId: string
  description: string
  attachmentIds: string[]
}

export type UpdateRoomTransferDraft = <K extends keyof RoomTransferFormDraft>(
  key: K,
  value: RoomTransferFormDraft[K],
) => void
