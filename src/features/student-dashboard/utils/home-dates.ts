import type {
  ResidencyRecordResponse,
  StudentCampaignState,
  StudentDebt,
} from '../../../common/types'

/** Một mốc thời gian sắp tới trên trang chủ sinh viên. */
export type HomeKeyDate = {
  key: string
  /** Ngày (yyyy-MM-dd hoặc ISO) của mốc. */
  date: string
  /** Khóa i18n trong `studentPortal.home.dates`. */
  kind: 'registrationOpens' | 'registrationCloses' | 'paymentDue' | 'stayEnds' | 'billCutoff'
  /** Tên đợt hoặc khoản thu đi kèm. */
  subject: string | null
  path: 'register' | 'debts' | 'residency' | 'utilityBills'
}

const day = (value: string) => value.slice(0, 10)

/**
 * Gom các mốc sắp tới (từ hôm nay trở đi): mở/đóng đăng ký của các đợt, hạn của khoản nợ gần nhất
 * và ngày hết hạn lưu trú; sắp theo ngày tăng dần, tối đa `limit` mốc.
 */
export function homeKeyDates(
  input: {
    campaign: StudentCampaignState | null
    debts: StudentDebt[]
    residence: ResidencyRecordResponse | null
    /** Ngày chốt hóa đơn điện nước kế tiếp (yyyy-MM-dd); null khi chưa có phòng hoặc chưa có lịch chốt. */
    utilityCutoff?: string | null
    today: string
  },
  limit = 4,
): HomeKeyDate[] {
  const items: HomeKeyDate[] = []
  const options = input.campaign?.campaigns?.length
    ? input.campaign.campaigns.map((option) => ({ state: option.state, campaign: option.campaign }))
    : input.campaign?.campaign &&
        (input.campaign.state === 'OPEN' || input.campaign.state === 'UPCOMING')
      ? [{ state: input.campaign.state, campaign: input.campaign.campaign }]
      : []
  for (const { state, campaign } of options) {
    const opening = state === 'UPCOMING'
    items.push({
      key: `campaign-${campaign.id}-${opening ? 'open' : 'close'}`,
      date: opening ? campaign.registrationStart : campaign.registrationEnd,
      kind: opening ? 'registrationOpens' : 'registrationCloses',
      subject: campaign.name,
      path: 'register',
    })
  }
  const nextDebt = input.debts
    .filter((debt) => debt.dueDate)
    .sort((a, b) => day(a.dueDate ?? '').localeCompare(day(b.dueDate ?? '')))[0]
  if (nextDebt?.dueDate) {
    items.push({
      key: `debt-${nextDebt.id}`,
      date: nextDebt.dueDate,
      kind: 'paymentDue',
      subject: nextDebt.title,
      path: 'debts',
    })
  }
  if (input.residence?.expectedEndDate && !input.residence.endedReason) {
    items.push({
      key: 'stay-end',
      date: input.residence.expectedEndDate,
      kind: 'stayEnds',
      subject: input.residence.roomCode,
      path: 'residency',
    })
  }
  if (input.utilityCutoff) {
    items.push({
      key: 'bill-cutoff',
      date: input.utilityCutoff,
      kind: 'billCutoff',
      subject: input.residence?.roomCode ?? null,
      path: 'utilityBills',
    })
  }
  return items
    .filter((item) => item.date && day(item.date) >= input.today)
    .sort((a, b) => day(a.date).localeCompare(day(b.date)))
    .slice(0, limit)
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000

/**
 * Lần chốt điện nước kế tiếp (sau thời điểm {@code now}) theo lịch đang áp dụng, trả về ngày theo giờ
 * Việt Nam (yyyy-MM-dd). Giống backend: ngày chốt lớn hơn số ngày của tháng thì lấy ngày cuối tháng.
 */
export function nextUtilityCutoff(schedule: { closeDay: number; closeHour: number }, now: Date) {
  const local = new Date(now.getTime() + VN_OFFSET_MS)
  for (let offset = 0; offset < 3; offset++) {
    const year = local.getUTCFullYear()
    const month = local.getUTCMonth() + offset
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    const day = Math.min(schedule.closeDay, lastDay)
    const closeAt = Date.UTC(year, month, day, schedule.closeHour) - VN_OFFSET_MS
    if (closeAt > now.getTime()) {
      return new Date(closeAt + VN_OFFSET_MS).toISOString().slice(0, 10)
    }
  }
  return null
}
