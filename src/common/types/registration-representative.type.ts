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
}
export type RegistrationRepresentativeQuery = {
  page: number
  size: number
  studentName: string
  campaign: string
  room: string
}

export type RegistrationRepresentativeOptions = {
  campaigns: { value: string; label: string }[]
  rooms: { value: string; label: string }[]
}
