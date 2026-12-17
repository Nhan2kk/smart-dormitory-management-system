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
    /** Đợt theo kỳ lưu trú không còn thời gian nhận phòng của khóa. */
    checkInStart?: string | null
    checkInEnd?: string | null
    quota: number
  }>
  description: string
  version?: number
  /** Chỉ tiêu theo tòa — bắt buộc cho từng tòa khi scopeType = SELECTED_BUILDINGS. */
  buildingQuotas: Array<{ buildingId: string; quota: number }>
  /** Kỳ lưu trú của đợt (bắt buộc); một kỳ có nhiều đợt đăng ký. */
  stayTermId: string
  /** Ngày bắt đầu ở của đợt (yyyy-MM-dd), nằm trong kỳ; mặc định ngày đầu kỳ. */
  stayStartDate: string
  /** Luôn là ngày cuối kỳ (backend tự lấy theo kỳ); ngày kết thúc tính là ngày ở. */
  stayEndDate: string
}

/** Giường còn trống của từng tòa đang hoạt động — mức tối đa của chỉ tiêu. */
export type CampaignFreeBeds = {
  buildings: Array<{ buildingId: string; buildingName: string; freeBeds: number }>
}

/** Tham số gợi ý cho đợt kỳ sau (POST /{id}/next-suggestion). */
export type NextCampaignSuggestion = {
  sourceCampaignId: string
  sourceCampaignCode: string
  suggestion: Omit<CampaignSaveBody, 'version'> & { version?: number | null }
  bedCapacity: number
  currentRegisteredCount: number
}

/** Lượt đã dùng/còn lại. used = chờ thanh toán + đã thanh toán + đã duyệt; remaining null = không giới hạn. */
export type QuotaUsage = {
  quota: number | null
  used: number
  pending: number
  remaining: number | null
}

export type CampaignStats = {
  total: QuotaUsage
  cohorts: Array<{
    cohort: string
    yearOfStudy: number | null
    registrationStart: string
    registrationEnd: string
    usage: QuotaUsage
  }>
  buildings: Array<{
    buildingId: string
    buildingName: string
    usage: QuotaUsage
    freeBeds: number
    floors: Array<{
      floorId: string
      floorName: string
      gender: 'male' | 'female' | null
      freeBeds: number
    }>
  }>
}

type CampaignDto = Omit<
  CampaignSaveBody,
  'audiences' | 'version' | 'checkInInstructions' | 'description' | 'buildingQuotas'
> & {
  buildingQuotas: Array<{ buildingId: string; buildingName: string; quota: number }> | null
  id: string
  code: string
  checkInInstructions: string | null
  description: string | null
  status: 'UPCOMING' | 'OPEN' | 'CLOSED'
  registeredCount: number
  hasRegistrations: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
  version: number
  stayMonths: number | null
  stayStatus: RegistrationCampaign['stayStatus']
  warnings: string[] | null
  stayTermId: string | null
  stayTermCode: string | null
  stayTermName: string | null
  audiences: Array<
    Omit<CampaignSaveBody['audiences'][number], 'checkInStart' | 'checkInEnd'> & {
      checkInStart: string | null
      checkInEnd: string | null
    }
  >
}

export type CampaignSearch = {
  page: number
  size: number
  keyword?: string
  status?: string
  /** Id kỳ lưu trú; bỏ trống = mọi kỳ. */
  stayTermId?: string
  fromDate?: string
  toDate?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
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
      // "ALL" = mọi khóa; còn lại là năm học nhập học (vd "2026-2027") — hiển thị bằng cohortLabel()
      name: audience.audienceCode,
      registrationStart: audience.registrationStart,
      registrationEnd: audience.registrationEnd,
      checkInStart: audience.checkInStart ?? '',
      checkInEnd: audience.checkInEnd ?? '',
      quota: audience.quota,
    })),
    checkInInstructions: dto.checkInInstructions ?? '',
    scopeType: dto.scopeType,
    selectedBuildingIds: dto.selectedBuildingIds,
    buildingQuotas: dto.buildingQuotas ?? [],
    version: dto.version,
    stayStartDate: dto.stayStartDate ?? null,
    stayEndDate: dto.stayEndDate ?? null,
    stayMonths: dto.stayMonths ?? null,
    stayStatus: dto.stayStatus ?? null,
    warnings: dto.warnings ?? [],
    stayTermId: dto.stayTermId ?? null,
    stayTermCode: dto.stayTermCode ?? null,
    stayTermName: dto.stayTermName ?? null,
  }
}

const path = '/management/registration-campaigns'
export const registrationCampaignApi = {
  async reminderConfiguration() {
    return httpClient<{ daysBefore: number[] }>(`${path}/reminder-configuration`, {
      method: 'POST',
    })
  },
  async saveReminderConfiguration(daysBefore: number[]) {
    return httpClient<{ daysBefore: number[] }>(`${path}/reminder-configuration/update`, {
      method: 'POST',
      body: JSON.stringify({ daysBefore }),
    })
  },
  async search(query: CampaignSearch) {
    const result = await httpClient<PaginatedResponse<CampaignDto>>(`${path}/search`, {
      method: 'POST',
      body: JSON.stringify(query),
    })
    return { ...result, content: result.content.map(toCampaign) }
  },
  async details(id: string) {
    const result = await httpClient<CampaignDto>(`${path}/details`, {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
    return toCampaign(result)
  },
  async create(body: CampaignSaveBody) {
    return toCampaign(
      await httpClient<CampaignDto>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    )
  },
  async update(id: string, body: CampaignSaveBody) {
    return toCampaign(
      await httpClient<CampaignDto>(`${path}/${id}/update`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    )
  },
  /** Lượt đã dùng/còn lại theo đợt, khóa và tòa (kèm giường trống theo tầng). */
  async stats(id: string) {
    return httpClient<CampaignStats>(`${path}/${id}/stats`, { method: 'POST' })
  },
  /** Giường còn trống theo tòa cho đợt bắt đầu ở ngày stayStartDate ('' = hiện tại). */
  async freeBeds(stayStartDate: string) {
    return httpClient<CampaignFreeBeds>(`${path}/free-beds`, {
      method: 'POST',
      body: JSON.stringify({ stayStartDate: stayStartDate || null }),
    })
  },
  /** Gợi ý tham số đợt kỳ sau để điền sẵn form "Tạo đợt kỳ sau" (không lưu). */
  async nextSuggestion(id: string) {
    return httpClient<NextCampaignSuggestion>(`${path}/${id}/next-suggestion`, { method: 'POST' })
  },
  async close(id: string) {
    return toCampaign(await httpClient<CampaignDto>(`${path}/${id}/close`, { method: 'POST' }))
  },
  /** Xóa đợt chưa có đơn đăng ký; đợt đã có đơn thì API báo lỗi 409. */
  async remove(id: string) {
    return httpClient<void>(`${path}/delete`, { method: 'POST', body: JSON.stringify({ id }) })
  },
}
