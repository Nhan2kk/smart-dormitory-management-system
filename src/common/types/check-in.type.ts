export type CheckInStatus = 'pending' | 'completed' | 'issue_reported'

export interface HandoverAsset {
  id: string
  name: string
  category: string
  quantity: number
  status: 'ok' | 'issue' | 'unchecked'
  note?: string
  issueType?: string
  evidenceNames?: string[]
}

export interface CheckInMaintenanceRequest {
  id: string
  assetId: string
  assetName: string
  source: 'check_in'
  status: 'pending'
  description: string
  evidenceNames: string[]
}

export interface CheckInRoomTransferRequest {
  id: string
  status: 'pending' | 'approved' | 'rejected'
  submittedAt: string
  desiredBuilding: string
  desiredRoom: string
  desiredBed: string
  reason: string
}

export interface CheckInRecord {
  id: string
  registrationId: string
  studentId: string // MSSV
  studentName: string
  roomCode: string
  bedCode: string
  location: string // Khu/Tòa/Tầng
  building: string
  floor: string
  roomType: string
  expectedCheckInDate: string
  actualCheckInDate?: string
  stayStartDate: string
  status: CheckInStatus
  staffName?: string
  assets: HandoverAsset[]
  initialElectricity: number
  initialWater: number
  depositPaid: number
  hasSignature: boolean
  issueDescription?: string
  lockedAt?: string
  maintenanceRequests?: CheckInMaintenanceRequest[]
  roomTransferRequest?: CheckInRoomTransferRequest
}

export interface CheckInSubmissionResult {
  completedAt: string
  maintenanceRequests: CheckInMaintenanceRequest[]
}

export interface CheckInRoomTransferResult {
  request: CheckInRoomTransferRequest
}
