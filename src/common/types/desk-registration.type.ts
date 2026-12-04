/** Đợt đã đóng nhưng còn trong kỳ lưu trú nên nhân viên vẫn đăng ký hộ được. */
export type DeskCampaign = {
  id: string
  code: string
  name: string
  stayStartDate: string
  stayEndDate: string
}

export type DeskBed = {
  id: string
  code: string
  /** Ngày trống (yyyy-MM-dd) của giường còn người ở kỳ trước; null nếu đã trống. */
  availableFrom: string | null
}

export type DeskRoom = {
  id: string
  code: string
  buildingName: string
  floorName: string
  billedMonths: number
  totalAmount: number
  beds: DeskBed[]
}

export type DeskRoomOptions = {
  student: {
    studentCode: string
    fullName: string
    className: string | null
    faculty: string | null
  }
  rooms: DeskRoom[]
}
