import type { RoomTransferAttachment, RoomTransferHistoryItem } from './room-transfer-request.type'

export type RoomCheckoutRequestStatus = 'pending' | 'approved' | 'rejected'

export type RoomCheckoutRequest = {
  id: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  room: string
  floor: string
  bed: string
  building: string
  submittedAt: string
  expectedCheckoutDate: string
  status: RoomCheckoutRequestStatus
  reason: string
  studentNote: string
  attachments: RoomTransferAttachment[]
  history: RoomTransferHistoryItem[]
}
