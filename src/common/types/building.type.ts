export interface BuildingRecord {
  id: string
  name: string
  floors: number
  rooms: number
  occupiedRooms: number
  occupancyRate: number
  status: 'active' | 'inactive'
  baseRoomPrice: number
  /** Tổng hợp giới tính các tầng; null = chưa phân khu. */
  genderSummary?: 'male' | 'female' | 'mixed' | null
  /** Số giường còn trống (không tính phòng bảo trì) — gợi ý chỉ tiêu cho đợt đăng ký. */
  freeBeds?: number
}

export interface FloorRecord {
  id: string
  name: string
  symbol: string
  buildingId: string
  buildingName: string
  rooms: number
  beds: number
  occupancyRate: number
  status: 'active' | 'empty' | 'maintenance' | 'disabled'
  template: string
  baseRoomPrice: number
  /** Tầng dành cho nam/nữ; null = chưa phân khu. */
  gender?: 'male' | 'female' | null
}
