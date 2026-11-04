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
  /** Giới tính cấu hình ở cấp tòa (áp cho mọi tầng); null = phân khu theo từng tầng. */
  gender?: 'male' | 'female' | null
  /** Số giường còn trống (không tính phòng bảo trì) — gợi ý chỉ tiêu cho đợt đăng ký. */
  freeBeds?: number
  /** Thời điểm giá tòa thay đổi lần cuối (ISO). */
  priceUpdatedAt?: string | null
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
  /** Nguồn giá đang áp dụng: theo tòa hoặc giá riêng của tầng. */
  priceSource?: FacilityPriceSource
  /** Thời điểm giá tầng thay đổi lần cuối (ISO). */
  priceUpdatedAt?: string | null
}

/** Cấp đặt ra giá đang áp dụng; giá cập nhật sau cùng (tòa → tầng → phòng) thắng. */
export type FacilityPriceSource = 'building' | 'floor' | 'room'
