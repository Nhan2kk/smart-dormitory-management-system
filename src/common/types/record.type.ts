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
  /** Ngày kết thúc lưu trú dự kiến = ngày thanh toán đăng ký + thời hạn đăng ký. */
  expectedEndDate: string | null
}
