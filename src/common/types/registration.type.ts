// ─── Dormitory Registration Types ──────────────────────────────────────────

export type DormRegistrationStep = 1 | 2 | 3 | 4 | 5

export type BedStatus = 'available' | 'occupied' | 'maintenance' | 'reserved'

export type RoomRegistrationStatus = 'available' | 'full' | 'maintenance'

export type PricingPeriod = '6months' | '1year'

export interface DormBuilding {
  id: string
  name: string
  area: string // e.g. "Khu trung tâm"
  floors: number
  status: 'active' | 'inactive'
  /** Giới tính tòa chỉ dành cho (null = không giới hạn hoặc phân khu hỗn hợp). */
  gender?: 'male' | 'female' | null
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
  'pending_payment' | 'paid' | 'approved' | 'rejected' | 'cancelled' | 'expired' | 'completed'

export interface RegistrationRecord {
  id: string
  campaignId: string
  campaignCode: string
  studentId: string
  buildingId: string
  buildingName: string
  floorId: string
  floorName: string
  roomId: string
  roomCode: string
  bedId: string
  bedCode: string
  pricingPeriod: PricingPeriod
  totalAmount: number
  status: RegistrationStatus
  paymentDeadline: string | null
  paidAt: string | null
  processedNote: string | null
  processedBy: string | null
  processedAt: string | null
  createdAt: string
  updatedAt: string
}
