import type {
  AdminDashboardGranularity,
  AdminDashboardPeriod,
  AdminDashboardRange,
} from '../../../common/types'

export const DASHBOARD_PRESET_PERIODS = ['today', 'week', 'month', 'semester', 'year'] as const

const DAY_MS = 86_400_000
const pad = (value: number) => String(value).padStart(2, '0')

export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const parseDateKey = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const isDateKey = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseDateKey(value).getTime())

/** Số ngày của khoảng, tính cả ngày đầu và ngày cuối. */
export const countDays = (from: string, to: string) =>
  Math.round((parseDateKey(to).getTime() - parseDateKey(from).getTime()) / DAY_MS) + 1

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

/** Học kỳ: HK1 từ tháng 9 đến tháng 1, HK2 từ tháng 2 đến tháng 6, học kỳ hè tháng 7–8. */
function semesterStart(today: Date) {
  const month = today.getMonth()
  const year = today.getFullYear()
  if (month >= 8) return new Date(year, 8, 1)
  if (month === 0) return new Date(year - 1, 8, 1)
  if (month <= 5) return new Date(year, 1, 1)
  return new Date(year, 6, 1)
}

function granularityOf(days: number): AdminDashboardGranularity {
  if (days <= 1) return 'hour'
  if (days <= 31) return 'day'
  if (days <= 120) return 'week'
  return 'month'
}

export function resolveDashboardRange(
  period: AdminDashboardPeriod,
  custom?: { from: string; to: string },
  today = new Date(),
): AdminDashboardRange {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  let from = end
  let to = end

  if (period === 'week') from = addDays(end, -6)
  if (period === 'month') from = new Date(end.getFullYear(), end.getMonth(), 1)
  if (period === 'semester') from = semesterStart(end)
  if (period === 'year') from = new Date(end.getFullYear(), 0, 1)
  if (period === 'custom' && custom) {
    from = parseDateKey(custom.from)
    to = parseDateKey(custom.to)
  }

  const fromKey = toDateKey(from)
  const toKey = toDateKey(to)
  return {
    period,
    from: fromKey,
    to: toKey,
    granularity: granularityOf(countDays(fromKey, toKey)),
  }
}

/** Đọc bộ lọc từ URL (`?period=&from=&to=`); giá trị không hợp lệ quay về `month`. */
export function readDashboardRange(params: URLSearchParams): AdminDashboardRange {
  const period = params.get('period')
  const from = params.get('from')
  const to = params.get('to')
  if (period === 'custom' && isDateKey(from) && isDateKey(to) && from <= to) {
    return resolveDashboardRange('custom', { from, to })
  }
  if (DASHBOARD_PRESET_PERIODS.includes(period as (typeof DASHBOARD_PRESET_PERIODS)[number])) {
    return resolveDashboardRange(period as AdminDashboardPeriod)
  }
  return resolveDashboardRange('month')
}

/** Khoảng tùy chọn tối đa một năm. */
export const MAX_CUSTOM_RANGE_DAYS = 366
