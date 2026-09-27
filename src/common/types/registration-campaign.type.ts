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
  version?: number
}

export type StudentCampaignAudience = {
  audienceCode: string
  registrationStart: string
  registrationEnd: string
  checkInStart: string | null
  checkInEnd: string | null
}

export type StudentCampaignState = {
  state: 'OPEN' | 'UPCOMING' | 'NONE'
  message: string | null
  campaign: {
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
  } | null
}
