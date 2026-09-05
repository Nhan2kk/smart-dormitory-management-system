export type RegistrationCampaignStatus = 'open' | 'upcoming' | 'closed' | 'draft'

export type RegistrationAudience = {
  id: string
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
  status: RegistrationCampaignStatus
  description: string
  createdBy: string
  createdAt: string
  audiences: RegistrationAudience[]
}
