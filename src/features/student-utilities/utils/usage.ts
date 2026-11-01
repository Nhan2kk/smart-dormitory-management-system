import type {
  UtilityChartPoint,
  UtilityConsumptionRecord,
  UtilitySummary,
} from '../../../common/types'
import type { StudentMonthlyUsage } from '../api/student-utilities.api'

const vietnamDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function dateOf(timestamp: string): string {
  // Telemetry timestamps mark the end of each measured interval.
  const parts = vietnamDate.formatToParts(new Date(new Date(timestamp).getTime() - 1))
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** Ngày (giờ VN) bắt đầu ở; ngày trước đó không phải "thiếu dữ liệu". */
export function stayStartDate(visibleFrom: string | null | undefined): string | null {
  const at = visibleFrom ? Date.parse(visibleFrom) : NaN
  // dateOf lùi 1ms cho mốc cuối khoảng đo; khoảng đo đầu tiên kết thúc lúc visibleFrom + 1h.
  return Number.isFinite(at) ? dateOf(new Date(at + 3_600_000).toISOString()) : null
}

/** Tháng YYYY-MM đầu tiên được xem số đo. */
export function firstVisibleMonth(visibleFrom: string | null | undefined): string | null {
  return stayStartDate(visibleFrom)?.slice(0, 7) ?? null
}

type Daily = UtilityConsumptionRecord & { electricitySamples: number; waterSamples: number }

export function aggregateUsage(
  data: StudentMonthlyUsage,
  month: string,
): {
  records: UtilityConsumptionRecord[]
  summary: UtilitySummary | null
  seriesByDate: Map<string, UtilityChartPoint[]>
} {
  const visibleFrom = data.visibleFrom ? Date.parse(data.visibleFrom) : NaN
  // Server đã lọc; chặn thêm số đo có khoảng (recordedAt - 1h, recordedAt] chưa nằm sau mốc vào ở.
  const beforeStay = (recordedAt: string) =>
    data.residencyStatus === 'NOT_CHECKED_IN' ||
    (Number.isFinite(visibleFrom) && Date.parse(recordedAt) <= visibleFrom)
  const days = new Map<string, Daily>()
  const seriesByDate = new Map<string, UtilityChartPoint[]>()
  const getDay = (date: string) => {
    let day = days.get(date)
    if (!day) {
      day = {
        id: `${data.roomCode}-${date}`,
        date,
        electricityStartKwh: 0,
        electricityEndKwh: 0,
        electricityConsumptionKwh: 0,
        electricityAmount: null,
        electricityAverageKw: 0,
        electricityPeakKw: 0,
        waterStartM3: 0,
        waterEndM3: 0,
        waterConsumptionM3: 0,
        waterAmount: null,
        waterAverageLiterPerHour: 0,
        waterPeakLiterPerHour: 0,
        electricitySamples: 0,
        waterSamples: 0,
      }
      days.set(date, day)
    }
    return day
  }
  const addPoint = (date: string, point: UtilityChartPoint) => {
    const series = seriesByDate.get(date) ?? []
    const existing = series.find((item) => item.timestamp === point.timestamp)
    if (existing) {
      existing.electricityKwh += point.electricityKwh
      existing.waterLiter += point.waterLiter
    } else {
      series.push(point)
      seriesByDate.set(date, series)
    }
  }

  for (const reading of [...(data.electricity ?? [])].sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt),
  )) {
    if (!reading.metrics || beforeStay(reading.recordedAt)) continue
    const date = dateOf(reading.recordedAt)
    if (!date.startsWith(month)) continue
    const day = getDay(date)
    if (day.electricitySamples === 0) day.electricityStartKwh = reading.metrics.startKwh
    day.electricityEndKwh = reading.metrics.endKwh
    day.electricityConsumptionKwh += Math.max(0, reading.metrics.consumptionKwh)
    day.electricityAverageKw += reading.metrics.avgPowerW / 1000
    day.electricityPeakKw = Math.max(day.electricityPeakKw, reading.metrics.peakPowerW / 1000)
    day.electricitySamples++
    addPoint(date, {
      timestamp: reading.recordedAt,
      electricityKwh: Math.max(0, reading.metrics.consumptionKwh),
      waterLiter: 0,
    })
  }
  for (const reading of [...(data.water ?? [])].sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt),
  )) {
    if (!reading.metrics || beforeStay(reading.recordedAt)) continue
    const date = dateOf(reading.recordedAt)
    if (!date.startsWith(month)) continue
    const day = getDay(date)
    if (day.waterSamples === 0) day.waterStartM3 = reading.metrics.startM3
    day.waterEndM3 = reading.metrics.endM3
    day.waterConsumptionM3 += Math.max(0, reading.metrics.consumptionM3)
    day.waterAverageLiterPerHour += reading.metrics.avgFlowRateLpm * 60
    day.waterPeakLiterPerHour = Math.max(
      day.waterPeakLiterPerHour,
      reading.metrics.peakFlowRateLpm * 60,
    )
    day.waterSamples++
    addPoint(date, {
      timestamp: reading.recordedAt,
      electricityKwh: 0,
      waterLiter: Math.max(0, reading.metrics.consumptionM3) * 1000,
    })
  }

  const records = [...days.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      ...day,
      electricityAmount: null,
      waterAmount: null,
      electricityAverageKw: day.electricitySamples
        ? day.electricityAverageKw / day.electricitySamples
        : 0,
      waterAverageLiterPerHour: day.waterSamples
        ? day.waterAverageLiterPerHour / day.waterSamples
        : 0,
    }))
  for (const series of seriesByDate.values())
    series.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  const summary = records.length
    ? {
        month,
        electricityKwh: records.reduce((sum, day) => sum + day.electricityConsumptionKwh, 0),
        electricityCost: data.electricityEstimatedCost,
        electricityChangePercent: null,
        waterM3: records.reduce((sum, day) => sum + day.waterConsumptionM3, 0),
        waterCost: data.waterEstimatedCost,
        waterChangePercent: null,
        usageStatus: 'normal' as const,
      }
    : null
  return { records, summary, seriesByDate }
}
