// Kiểu dữ liệu cho chọn giường realtime khi đăng ký KTX.

/** Giường sinh viên đang giữ tạm khi chọn (chưa tạo đăng ký). */
export interface BedHold {
  bedId: string
  roomId: string
  floorId: string
  buildingId: string
  /** Hạn nếu ngừng gia hạn (đóng tab, mất mạng). */
  expiresAt: string
  /** Mốc giữ tối đa kể từ lúc bấm chọn (mặc định 10 phút); quá mốc thì tự nhả. */
  holdDeadline: string
}

/** Số giường còn chọn được theo phòng/tầng/tòa; id vắng mặt nghĩa là đã hết chỗ. */
export interface BedAvailabilitySnapshot {
  heldBedIds: string[]
  myHold: BedHold | null
  rooms: Record<string, number>
  floors: Record<string, number>
  buildings: Record<string, number>
  at: string
  /** Giường đang có người nhưng đặt trước được cho kỳ của đợt: bedId → ngày trống (yyyy-MM-dd). */
  preBookableBeds?: Record<string, string>
  /**
   * Kỳ của đợt có tầng đặt giới tính riêng: số theo tòa trong sự kiện realtime vẫn theo giới tính hiện tại,
   * nên không dùng mà tải lại ảnh chụp.
   */
  termGenders?: boolean
}

/** Sự kiện `/topic/registration/beds`. */
export interface BedAvailabilityEvent {
  bedId: string
  roomId: string
  floorId: string
  buildingId: string
  status: 'available' | 'held' | 'reserved' | 'occupied' | 'maintenance'
  roomAvailable: number
  floorAvailable: number
  buildingAvailable: { all: number; male: number; female: number }
  at: string
}
