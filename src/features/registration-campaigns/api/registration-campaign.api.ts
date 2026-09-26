import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, RegistrationCampaign } from '../../../common/types'

type Semester = 'SEMESTER_1' | 'SEMESTER_2' | 'SUMMER'
type PaymentMode = 'IMMEDIATE' | 'HOURS_AFTER_BOOKING' | 'SPECIFIC_DEADLINE'
type ScopeType = 'ALL_BUILDINGS' | 'SELECTED_BUILDINGS'

export type CampaignSaveBody = {
  name: string
  academicYear: string
  semester: Semester
  registrationStart: string
  registrationEnd: string
  paymentMode: PaymentMode
  paymentWindowMinutes: number | null
  paymentDeadline: string | null
  checkInStart: string
  checkInEnd: string
  checkInInstructions: string
  stayStart: string
  stayEnd: string
  totalQuota: number
  scopeType: ScopeType
  selectedBuildingIds: string[]
  audiences: Array<{
    audienceCode: string
    registrationStart: string
    registrationEnd: string
    quota: number
  }>
  description: string
  version?: number
}

type CampaignDto = Omit<CampaignSaveBody, 'audiences' | 'version'> & {
  id: string
  code: string
  status: 'UPCOMING' | 'OPEN' | 'CLOSED' | 'CANCELLED'
  registeredCount: number
  hasRegistrations: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
  version: number
  audiences: CampaignSaveBody['audiences']
}

export type CampaignSearch = {
  page: number
  size: number
  keyword?: string
  academicYear?: string
  semester?: Semester
  status?: string
  fromDate?: string
  toDate?: string
}

const semesterFromApi = { SEMESTER_1: 'semester1', SEMESTER_2: 'semester2', SUMMER: 'summer' } as const
export const semesterToApi = { semester1: 'SEMESTER_1', semester2: 'SEMESTER_2', summer: 'SUMMER' } as const
const audienceNames: Record<string, string> = {
  FIRST_YEAR: 'firstYear', SECOND_YEAR: 'secondYear', THIRD_YEAR: 'thirdYear',
  FOURTH_YEAR: 'fourthYear', OTHER: 'other', ALL: 'all',
}

export function toCampaign(dto: CampaignDto): RegistrationCampaign {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    academicYear: dto.academicYear,
    semester: semesterFromApi[dto.semester],
    registrationStart: dto.registrationStart,
    registrationEnd: dto.registrationEnd,
    stayStart: dto.stayStart,
    stayEnd: dto.stayEnd,
    quota: dto.totalQuota,
    registered: dto.registeredCount,
    hasRegistrations: dto.hasRegistrations,
    status: dto.status.toLowerCase() as RegistrationCampaign['status'],
    description: dto.description ?? '',
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    audiences: dto.audiences.map((audience) => ({
      id: audience.audienceCode,
      code: audience.audienceCode,
      name: `registrationCampaign.audiences.${audienceNames[audience.audienceCode] ?? 'other'}`,
      registrationStart: audience.registrationStart,
      registrationEnd: audience.registrationEnd,
      quota: audience.quota,
    })),
    checkInStart: dto.checkInStart,
    checkInEnd: dto.checkInEnd,
    checkInInstructions: dto.checkInInstructions,
    paymentMode: dto.paymentMode,
    paymentWindowMinutes: dto.paymentWindowMinutes,
    paymentDeadline: dto.paymentDeadline,
    scopeType: dto.scopeType,
    selectedBuildingIds: dto.selectedBuildingIds,
    version: dto.version,
  }
}

const path = '/management/registration-campaigns'
export const registrationCampaignApi = {
  async search(query: CampaignSearch) {
    const result = await httpClient<PaginatedResponse<CampaignDto>>(`${path}/search`, {
      method: 'POST', body: JSON.stringify(query),
    })
    return { ...result, content: result.content.map(toCampaign) }
  },
  async details(id: string) {
    const result = await httpClient<CampaignDto>(`${path}/details`, {
      method: 'POST', body: JSON.stringify({ id }),
    })
    return toCampaign(result)
  },
  async create(body: CampaignSaveBody) {
    return toCampaign(await httpClient<CampaignDto>(path, {
      method: 'POST', body: JSON.stringify(body),
    }))
  },
  async update(id: string, body: CampaignSaveBody) {
    return toCampaign(await httpClient<CampaignDto>(`${path}/${id}/update`, {
      method: 'POST', body: JSON.stringify(body),
    }))
  },
  async close(id: string) {
    return toCampaign(await httpClient<CampaignDto>(`${path}/${id}/close`, { method: 'POST' }))
  },
  async cancel(id: string) {
    return toCampaign(await httpClient<CampaignDto>(`${path}/${id}/cancel`, { method: 'POST' }))
  },
}
