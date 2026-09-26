export type RegistrationCampaignStatus = 'open' | 'upcoming' | 'closed' | 'cancelled'

export type RegistrationAudience = {
  id: string
  code?: string
  name: string
  registrationStart: string
  registrationEnd: string
  quota: number
}

export type RegistrationCampaign = {
  id: string
  code: string
  name: string
  academicYear: string
  semester: 'semester1' | 'semester2' | 'summer'
  registrationStart: string
  registrationEnd: string
  stayStart: string
  stayEnd: string
  quota: number
  registered: number
  hasRegistrations?: boolean
  status: RegistrationCampaignStatus
  description: string
  createdBy: string
  createdAt: string
  audiences: RegistrationAudience[]
  checkInStart?: string
  checkInEnd?: string
  checkInInstructions?: string
  paymentMode?: 'IMMEDIATE' | 'HOURS_AFTER_BOOKING' | 'SPECIFIC_DEADLINE'
  paymentWindowMinutes?: number | null
  paymentDeadline?: string | null
  scopeType?: 'ALL_BUILDINGS' | 'SELECTED_BUILDINGS'
  selectedBuildingIds?: string[]
  version?: number
}
