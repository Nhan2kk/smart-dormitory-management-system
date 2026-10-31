export type RoomStatus = 'active' | 'empty' | 'maintenance'

export interface BedRecord {
  id: string
  code: string // e.g. 01, 02
  status: 'available' | 'occupied' | 'maintenance'
  studentName?: string
}

/** Sinh viên đang ở một giường (OCCUPIED) của phòng. */
export interface RoomResident {
  studentId: string
  studentCode: string
  fullName: string
  gender: 'male' | 'female' | 'other'
  phone: string | null
  email: string | null
  faculty: string | null
  className: string | null
  bedCode: string
  startDate: string | null
  endDate: string | null
}

export interface RoomRecord {
  id: string
  code: string // e.g. A101
  buildingId: string
  buildingName: string // e.g. Tòa A
  floorId: string
  floorName: string // e.g. Tầng 1 (T1)
  type: string // e.g. Phòng 4 người
  roomTypeId?: string | null
  roomTypeName?: string | null
  area: number // e.g. 18 (m2)
  capacity: number // e.g. 4 (số giường)
  hasBunkBeds?: boolean // e.g. true for bunk beds
  occupants: number // e.g. 4 (số người đang ở)
  status: RoomStatus
  price: number // synchronized from the room type
  notes?: string
  beds: BedRecord[]
  /** Giới tính của tầng chứa phòng; null = không phân khu. */
  gender?: 'male' | 'female' | null
}
