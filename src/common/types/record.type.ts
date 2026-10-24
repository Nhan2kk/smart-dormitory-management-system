export type ResidencyRecordType = 'new' | 'room_transfer' | 'checkout'

export interface ResidencyRecordResponse {
  id: string
  code: string
  studentId: string
  studentCode: string | null
  studentName: string | null
  recordType: ResidencyRecordType
  buildingId: string | null
  buildingName: string | null
  floorId: string | null
  floorName: string | null
  roomId: string | null
  roomCode: string | null
  bedId: string | null
  bedCode: string | null
  oldBuildingName: string | null
  oldRoomCode: string | null
  oldBedCode: string | null
  registrationId: string | null
  roomTransferRequestId: string | null
  roomCheckoutRequestId: string | null
  effectiveDate: string
  endedReason: string | null
  /** Thời hạn đăng ký của lần ở. */
  pricingPeriod: '6months' | '1year' | null
  /** Ngày hết hạn ở: ngày kết thúc kỳ (đơn theo kỳ) hoặc ngày thanh toán + thời hạn đăng ký (đơn cũ). */
  expectedEndDate: string | null
  /** Ngày bắt đầu ở của lần ở theo kỳ lưu trú (yyyy-MM-dd). */
  stayStartDate?: string | null
  /** Giá tháng đang áp dụng. */
  monthlyPrice?: number | null
}
