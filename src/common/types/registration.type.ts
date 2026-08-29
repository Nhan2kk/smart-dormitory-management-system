// ─── Dormitory Registration Types ──────────────────────────────────────────

export type DormRegistrationStep = 1 | 2 | 3 | 4 | 5

export type BedStatus = 'available' | 'occupied' | 'maintenance'

export type RoomRegistrationStatus = 'available' | 'full' | 'maintenance'

export type PricingPeriod = '6months' | '1year'

export interface DormBuilding {
  id: string
  name: string
  area: string // e.g. "Khu trung tâm"
  floors: number
  status: 'active' | 'inactive'
}

export interface DormFloor {
  id: string
  buildingId: string
  name: string // e.g. "Tầng 2"
  floorNumber: number
  totalRooms: number
  availableRooms: number
}

export interface DormRoom {
  id: string
  code: string // e.g. "A2.01"
  buildingId: string
  floorId: string
  capacity: number
  occupants: number
  hasBunkBeds: boolean
  pricePerMonth: number
  status: RoomRegistrationStatus
  beds: DormBed[]
}

export interface DormBed {
  id: string
  code: string // e.g. "01"
  label: string // e.g. "Giường 01"
  status: BedStatus
  bunkLevel?: 1 | 2 // 1 = bottom, 2 = top (for bunk beds)
  studentName?: string
}

export interface DormRegistrationSelection {
  building: DormBuilding | null
  floor: DormFloor | null
  room: DormRoom | null
  bed: DormBed | null
  pricingPeriod: PricingPeriod
}

export type RegistrationStatus =
  | 'draft'
  | 'pending_payment'
  | 'paid'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'expired'

export interface RegistrationRecord {
  id: string
  studentId: string
  studentName: string
  faculty: string
  course: string
  gender: string
  semester: string
  registrationType: string
  expectedDuration: string
  buildingId: string
  buildingName: string
  floorId: string
  floorName: string
  roomId: string
  roomCode: string
  bedId: string
  bedLabel: string
  pricingPeriod: PricingPeriod
  totalAmount: number
  status: RegistrationStatus
  paymentDeadline: string | null
  rejectionReason: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  notes: string | null
  createdBy: string
  createdAt: string
  updatedBy: string | null
  updatedAt: string | null
}

export type CheckInStatus = 'pending' | 'checked_in' | 'issue_reported'

export interface CheckInRecord {
  id: string
  registrationId: string
  studentId: string
  studentName: string
  roomId: string
  roomCode: string
  bedId: string
  bedLabel: string
  location: string // "Khu/Tòa/Tầng"
  checkInDate: string
  startDate: string
  status: CheckInStatus
  staffId: string | null
  assetsChecklist: AssetCheckItem[]
  initialElectricity: number
  initialWater: number
  deposit: number
  handoverDocument: string | null
  signature: string | null
  notes: string | null
  createdBy: string
  createdAt: string
  updatedBy: string | null
  updatedAt: string | null
}

export interface AssetCheckItem {
  id: string
  name: string
  quantity: number
  condition: 'good' | 'damaged' | 'missing'
  notes?: string
}
