import type { StudentMonthlyUsage } from '../../student-utilities/api/student-utilities.api'

const DAY = 86_400_000
const VN_OFFSET = 7 * 3_600_000

/** Ngày lịch Việt Nam; không phụ thuộc múi giờ máy người dùng. */
export function dashboardDate(now: Date) {
  return new Date(now.getTime() + VN_OFFSET).toISOString().slice(0, 10)
}

/** Bảy ngày gồm hôm nay; đầu tháng cần lấy cả tháng trước để đủ dữ liệu biểu đồ. */
export function dashboardWindow(now: Date) {
  const today = dashboardDate(now)
  const end = Date.parse(`${today}T00:00:00Z`)
  const dates = Array.from({ length: 7 }, (_, i) =>
    new Date(end - (6 - i) * DAY).toISOString().slice(0, 10),
  )
  return { today, dates, months: [...new Set(dates.map((date) => date.slice(0, 7)))] }
}

/** Mốc bắt đầu xem số đo mới nhất trong các phản hồi (ms), null nếu không có. */
function usageVisibleFrom(data: StudentMonthlyUsage[]) {
  let latest: number | null = null
  for (const month of data) {
    const at = month.visibleFrom ? Date.parse(month.visibleFrom) : NaN
    if (Number.isFinite(at) && (latest == null || at > latest)) latest = at
  }
  return latest
}

/**
 * Số đo là tiêu thụ cả phòng. null = thiếu số đo, 0 = đã đo được mức tiêu thụ bằng 0.
 * Mốc IoT là cuối khoảng đo: 00:00 thuộc khoảng đo của ngày trước (cùng quy tắc màn điện nước).
 */
export function dashboardUsage(data: StudentMonthlyUsage[], now: Date) {
  // Chuyển phòng giữa hai lần gọi API: không cộng dữ liệu hai phòng thành một biểu đồ.
  if (new Set(data.map((month) => month.roomCode)).size > 1)
    throw new Error('Room changed while loading dashboard usage')
  const { today, dates: windowDates } = dashboardWindow(now)
  const notCheckedIn = data.some((month) => month.residencyStatus === 'NOT_CHECKED_IN')
  const visibleFrom = usageVisibleFrom(data)
  // Ngày trước khi vào ở không phải "thiếu số đo": bỏ khỏi trục, chỉ vẽ từ ngày nhận phòng tới hôm nay.
  const firstDate = visibleFrom == null ? null : dashboardDate(new Date(visibleFrom))
  const dates = notCheckedIn
    ? []
    : firstDate == null
      ? windowDates
      : windowDates.filter((date) => date >= firstDate)
  const seen = { electricity: new Set<number>(), water: new Set<number>() }
  const days = new Map<string, { date: string; electricity: number | null; water: number | null }>()
  const totals: { electricity: number | null; water: number | null } = {
    electricity: null,
    water: null,
  }
  const add = (
    metric: 'electricity' | 'water',
    timestamp: string,
    quantity: number | undefined,
  ) => {
    const end = Date.parse(timestamp)
    if (
      !Number.isFinite(end) ||
      end > now.getTime() ||
      notCheckedIn ||
      // Server đã lọc; chặn thêm khoảng đo (end - 1h, end] chưa nằm hẳn sau mốc vào ở.
      (visibleFrom != null && end <= visibleFrom) ||
      typeof quantity !== 'number' ||
      !Number.isFinite(quantity) ||
      quantity < 0
    )
      return
    // Hai phản hồi tháng có thể cùng chứa mốc cuối giờ ngay ranh giới tháng.
    if (seen[metric].has(end)) return
    seen[metric].add(end)
    const date = dashboardDate(new Date(end - 1))
    if (date.slice(0, 7) === today.slice(0, 7)) totals[metric] = (totals[metric] ?? 0) + quantity
    if (!dates.includes(date)) return
    const row = days.get(date) ?? { date, electricity: null, water: null }
    row[metric] = (row[metric] ?? 0) + quantity
    days.set(date, row)
  }
  for (const month of data) {
    for (const row of month.electricity ?? [])
      add('electricity', row.recordedAt, row.metrics?.consumptionKwh)
    for (const row of month.water ?? []) add('water', row.recordedAt, row.metrics?.consumptionM3)
  }
  return {
    totals,
    // Giữ ngày thiếu dữ liệu trên trục thời gian; không vẽ cột 0 giả.
    chart: dates.map((date) => days.get(date) ?? { date, electricity: null, water: null }),
    hasChartData: days.size > 0,
    roomCode: data.at(-1)?.roomCode ?? null,
    visibleFrom: visibleFrom == null ? null : new Date(visibleFrom).toISOString(),
    notCheckedIn,
  }
}
