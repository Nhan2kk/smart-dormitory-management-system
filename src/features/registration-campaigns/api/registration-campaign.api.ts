import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, RegistrationCampaign } from '../../../common/types'

type ScopeType = 'ALL_BUILDINGS' | 'SELECTED_BUILDINGS'

export type CampaignSaveBody = {
  name: string
  registrationStart: string
  registrationEnd: string
  checkInInstructions: string
  totalQuota: number
  scopeType: ScopeType
  selectedBuildingIds: string[]
  audiences: Array<{
    audienceCode: string
    registrationStart: string
    registrationEnd: string
    checkInStart: string
    checkInEnd: string
    quota: number
  }>
  description: string
  version?: number
}

type CampaignDto = Omit<CampaignSaveBody, 'audiences' | 'version' | 'checkInInstructions' | 'description'> & {
  id: string
  code: string
  checkInInstructions: string | null
  description: string | null
  status: 'UPCOMING' | 'OPEN' | 'CLOSED' | 'CANCELLED'
  registeredCount: number
  hasRegistrations: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
  version: number
  audiences: Array<Omit<CampaignSaveBody['audiences'][number], 'checkInStart' | 'checkInEnd'> & {
    checkInStart: string | null
    checkInEnd: string | null
  }>
}

export type CampaignSearch = {
  page: number
  size: number
  keyword?: string
  status?: string
  fromDate?: string
  toDate?: string
}

const audienceNames: Record<string, string> = {
  FIRST_YEAR: 'firstYear', SECOND_YEAR: 'secondYear', THIRD_YEAR: 'thirdYear',
  FOURTH_YEAR: 'fourthYear', OTHER: 'other', ALL: 'all',
}

export function toCampaign(dto: CampaignDto): RegistrationCampaign {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    registrationStart: dto.registrationStart,
    registrationEnd: dto.registrationEnd,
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
      checkInStart: audience.checkInStart ?? '',
      checkInEnd: audience.checkInEnd ?? '',
      quota: audience.quota,
    })),
    checkInInstructions: dto.checkInInstructions ?? '',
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
