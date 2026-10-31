export interface BuildingRecord {
  id: string
  name: string
  floors: number
  rooms: number
  occupiedRooms: number
  occupancyRate: number
  status: 'active' | 'inactive'
  priceRange?: { min: number | null; max: number | null } | null
  baseRoomPrice: number
  /** Tổng hợp giới tính các tầng; null = chưa phân khu. */
  genderSummary?: 'male' | 'female' | 'mixed' | null
  /** Giới tính cấu hình ở cấp tòa (áp cho mọi tầng); null = phân khu theo từng tầng. */
  gender?: 'male' | 'female' | null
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
  priceRange?: { min: number | null; max: number | null } | null
  baseRoomPrice: number
  /** Tầng dành cho nam/nữ; null = chưa phân khu. */
  gender?: 'male' | 'female' | null
}
