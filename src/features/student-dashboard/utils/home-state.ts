import type {
  RegistrationRecord,
  ResidencyRecordResponse,
  StudentCampaignState,
} from '../../../common/types'
import { ALL_AUDIENCE_CODE, yearOfStudy } from '../../registration-campaigns/utils/cohort.ts'

/**
 * Trạng thái trang chủ sinh viên:
 * - resident: đang có phòng (hồ sơ lưu trú hiện tại).
 * - pending: đã có đơn đăng ký chưa kết thúc (chờ thanh toán/duyệt/nhận phòng).
 * - notEligible: có đợt đang mở nhưng không dành cho khóa của sinh viên.
 * - notRegistered: còn lại (có hoặc chưa có đợt mở).
 */
export type StudentHomeState = 'resident' | 'pending' | 'notEligible' | 'notRegistered'

const ACTIVE_REGISTRATION = new Set(['pending_payment', 'paid', 'approved'])

export function studentHomeState(
  residence: ResidencyRecordResponse | null,
  registration: RegistrationRecord | null,
  campaign: StudentCampaignState | null,
): StudentHomeState {
  if (residence?.roomCode && !residence.endedReason) return 'resident'
  if (registration && ACTIVE_REGISTRATION.has(registration.status)) return 'pending'
  if (campaign?.state === 'NOT_ELIGIBLE') return 'notEligible'
  const options = campaign?.campaigns ?? []
  const open = options.filter((option) => option.state === 'OPEN')
  if (open.length > 0 && open.every((option) => !option.eligible)) return 'notEligible'
  return 'notRegistered'
}

/** Các năm học được đăng ký ở những đợt đang mở mà sinh viên không thuộc đối tượng, tăng dần. */
export function eligibleYears(campaign: StudentCampaignState | null): number[] {
  const options = campaign?.campaigns ?? []
  const audiences = options.length
    ? options.filter((option) => !option.eligible).flatMap((option) => option.campaign.audiences)
    : (campaign?.campaign?.audiences ?? [])
  const years = audiences
    .filter((audience) => audience.audienceCode !== ALL_AUDIENCE_CODE)
    .flatMap((audience) => yearOfStudy(audience.audienceCode) ?? [])
  return [...new Set(years)].sort((a, b) => a - b)
}

/** Có đợt đăng ký đang mở mà sinh viên đặt giường được ngay. */
export function hasOpenCampaign(campaign: StudentCampaignState | null) {
  const options = campaign?.campaigns ?? []
  return options.length
    ? options.some((option) => option.state === 'OPEN' && option.eligible)
    : campaign?.state === 'OPEN'
}
