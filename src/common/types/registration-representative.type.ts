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
}
export type RegistrationRepresentativeQuery = {
  page: number
  size: number
  studentName: string
  campaign: string
  room: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export type RegistrationRepresentativeOptions = {
  campaigns: { value: string; label: string }[]
  rooms: { value: string; label: string }[]
}
