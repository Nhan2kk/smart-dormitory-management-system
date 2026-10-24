import type { AttachmentRecord } from './attachment.type'
import type { RoomTransferRequestStatus } from './room-transfer-request.type'

export type CheckInStatus = 'pending' | 'completed' | 'cancelled'

export type CheckInType = 'registration' | 'room_transfer'

export interface CheckInPreviousLocation {
  building: string | null
  floor: string | null
  room: string | null
  bed: string | null
}

export interface HandoverAsset {
  id: string
  name: string
  category: string
  quantity: number
  status: 'ok' | 'issue' | 'unchecked'
  note?: string
  issueType?: string
  evidence: AttachmentRecord[]
}

export interface CheckInMaintenanceRequest {
  id: string
  assetId: string
  assetName: string
  source: 'check_in'
  status: 'pending'
  description: string
}

export interface CheckInRoomTransferRequest {
  id: string
  status: RoomTransferRequestStatus
  submittedAt: string
  desiredBuilding: string
  desiredRoom: string
  desiredBed: string
  reason: string
}

export interface CheckInRecord {
  id: string
  registrationId: string
  studentId: string
  roomId: string
  roomCode: string
  bedId: string
  bedCode: string
  building: string
  floor: string
  roomType: string
  expectedCheckInDate: string
  actualCheckInDate?: string
  stayStartDate: string
  status: CheckInStatus
  assets: HandoverAsset[]
  initialElectricity: number
  initialWater: number
  depositPaid: number
  hasSignature: boolean
  lockedAt?: string
  checkInType: CheckInType
  // Chỉ có giá trị khi checkInType = 'room_transfer'
  roomTransferRequestId?: string
  previousLocation?: CheckInPreviousLocation
  maintenanceRequests?: CheckInMaintenanceRequest[]
  roomTransferRequest?: CheckInRoomTransferRequest
  /** Đơn theo kỳ lưu trú: nhận phòng từ ngày này (= ngày bắt đầu ở). */
  availableFrom?: string
  /** false khi chưa tới ngày bắt đầu ở hoặc giường chưa bàn giao — khóa nút gửi. */
  canSubmit?: boolean
  bedHandoverPending?: boolean
}

export interface CheckInSubmissionResult {
  completedAt: string
  maintenanceRequests: CheckInMaintenanceRequest[]
}

export interface CheckInRoomTransferResult {
  request: CheckInRoomTransferRequest
}
