export type CheckInStatus = 'pending' | 'completed' | 'issue_reported'

export interface HandoverAsset {
  id: string
  name: string
  category: string
  quantity: number
  status: 'ok' | 'issue' | 'unchecked'
  note?: string
}

export interface CheckInRecord {
  id: string
  registrationId: string
  studentId: string // MSSV
  studentName: string
  roomCode: string
  bedCode: string
  location: string // Khu/Tòa/Tầng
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
}
