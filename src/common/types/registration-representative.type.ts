export type RegistrationRepresentativeRow = {
  id: string
  studentId: string
  studentCode: string | null
  studentName: string
  campaignCode: string | null
  campaignName: string | null
  roomId: string
  roomCode: string
  bedCode: string
  status: string
  createdAt: string
  representativeId: string | null
  representativeName: string | null
  currentResident: boolean
  /** Kỳ lưu trú của đơn (yyyy-MM-dd); null với đơn cũ 6/12 tháng. */
  stayStartDate?: string | null
  stayEndDate?: string | null
  billedMonths?: number | null
  totalMonths?: number | null
  /** Tới ngày bắt đầu ở nhưng giường còn người cũ. */
  bedHandoverPending?: boolean
  /** Tên kỳ lưu trú của đợt. */
  stayTermName?: string | null
}
export type RegistrationRepresentativeQuery = {
  page: number
  size: number
  studentName: string
  campaign: string
  room: string
  /** Id kỳ lưu trú; trống = mọi kỳ. */
  stayTerm: string
  /** Trạng thái đơn viết thường; trống = mọi trạng thái. */
  status: string
  /** Id tòa; trống = mọi tòa. */
  building: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export type RegistrationRepresentativeOptions = {
  /** Đợt kèm kỳ lưu trú để ô đợt chỉ hiện đợt của kỳ đã chọn. */
  campaigns: { value: string; label: string; stayTermId: string | null }[]
  rooms: { value: string; label: string }[]
  stayTerms: { value: string; label: string }[]
  /** Kỳ chọn sẵn: kỳ đang diễn ra, không có thì kỳ đã qua gần nhất. */
  defaultStayTerm: string | null
  /** Đợt chọn sẵn: đợt đang mở, không có thì đợt đã kết thúc gần nhất. */
  defaultCampaign: string | null
  buildings: { value: string; label: string }[]
}

/** Số đơn theo trạng thái (khóa viết thường) với bộ lọc hiện tại, bỏ qua lọc trạng thái. */
export type RegistrationRepresentativeStats = {
  total: number
  byStatus: Record<string, number>
}
