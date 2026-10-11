export type RegistrationCampaignStatus = 'open' | 'upcoming' | 'closed' | 'cancelled'

export type RegistrationAudience = {
  id: string
  code?: string
  name: string
  registrationStart: string
  registrationEnd: string
  checkInStart: string
  checkInEnd: string
  quota: number
}

export type RegistrationCampaign = {
  id: string
  code: string
  name: string
  registrationStart: string
  registrationEnd: string
  quota: number
  registered: number
  hasRegistrations?: boolean
  status: RegistrationCampaignStatus
  description: string
  createdBy: string
  createdAt: string
  audiences: RegistrationAudience[]
  checkInInstructions?: string
  scopeType?: 'ALL_BUILDINGS' | 'SELECTED_BUILDINGS'
  selectedBuildingIds?: string[]
  /** Chỉ tiêu chỗ theo tòa (rỗng khi phạm vi toàn KTX). */
  buildingQuotas?: Array<{ buildingId: string; buildingName: string; quota: number }>
  version?: number
}

export type StudentCampaignAudience = {
  /** "ALL" (mọi khóa) hoặc năm học nhập học, vd "2026-2027". */
  audienceCode: string
  registrationStart: string
  registrationEnd: string
  checkInStart: string | null
  checkInEnd: string | null
  quota?: number | null
}

export type StudentCampaign = {
  id: string
  code: string
  name: string
  registrationStart: string
  registrationEnd: string
  checkInInstructions: string | null
  scopeType: 'ALL_BUILDINGS' | 'SELECTED_BUILDINGS'
  selectedBuildingIds: string[]
  audiences: StudentCampaignAudience[]
  description: string | null
  totalQuota?: number
}

/** Một đợt đang mở/sắp mở đối với sinh viên đang đăng nhập (nhiều đợt có thể chạy song song). */
export type StudentCampaignOption = {
  campaign: StudentCampaign
  state: 'OPEN' | 'UPCOMING'
  /** Đặt giường được ngay ở đợt này; false thì `reason` giải thích (vd chỉ dành cho khóa khác). */
  eligible: boolean
  reason: string | null
  audience: StudentCampaignAudience | null
  cohortRemaining: number | null
  totalRemaining: number
  buildings: Array<{
    buildingId: string
    buildingName: string
    quota: number | null
    remaining: number | null
  }>
}

export type StudentCampaignState = {
  /** NOT_ELIGIBLE: có đợt đang mở nhưng không dành cho khóa của sinh viên (xem message). */
  state: 'OPEN' | 'NOT_ELIGIBLE' | 'UPCOMING' | 'NONE'
  message: string | null
  campaign: StudentCampaign | null
  campaigns?: StudentCampaignOption[]
  cohort?: string | null
  yearOfStudy?: number | null
  gender?: 'male' | 'female' | null
}
