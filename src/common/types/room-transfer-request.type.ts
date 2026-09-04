export type RoomTransferRequestStatus = 'pending' | 'approved' | 'rejected'

export type RoomTransferLocation = {
  room: string
  floor: string
  bed: string
  building: string
}

export type RoomTransferAttachment = {
  id: string
  name: string
  size: string
  kind: 'document' | 'image'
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
}
