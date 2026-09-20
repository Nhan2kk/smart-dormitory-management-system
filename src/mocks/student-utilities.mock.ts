import type {
  UtilityAlert,
  UtilityChartRange,
  UtilityChartPoint,
  UtilityComparison,
  UtilityConsumptionRecord,
  UtilitySummary,
} from '../common/types'

const electricityHalfHourly = [
  0.1, 0.08, 0.07, 0.06, 0.05, 0.05, 0.04, 0.04, 0.03, 0.04, 0.03, 0.04, 0.05, 0.06, 0.06, 0.07,
  0.1, 0.11, 0.16, 0.18, 0.25, 0.3, 0.41, 0.45, 0.54, 0.55, 0.43, 0.38, 0.35, 0.32, 0.27, 0.25,
  0.25, 0.24, 0.36, 0.35, 0.25, 0.28, 0.44, 0.47, 0.5, 0.57, 0.64, 0.58, 0.47, 0.38, 0.25, 0.2,
]

const waterHalfHourly = [
  20, 16, 14, 12, 10, 10, 9, 9, 8, 9, 9, 11, 16, 26, 40, 80, 145, 275, 225, 155, 105, 52, 24, 15,
  12, 10, 10, 10, 12, 13, 14, 18, 28, 46, 76, 115, 135, 175, 205, 285, 195, 130, 78, 58, 52, 47, 42,
  38,
]

function createDaySeries(): UtilityChartPoint[] {
  return electricityHalfHourly.map((electricityKwh, index) => {
    const hour = String(Math.floor(index / 2)).padStart(2, '0')
    const minute = index % 2 === 0 ? '00' : '30'
    return {
      timestamp: `2026-09-24T${hour}:${minute}:00+07:00`,
      electricityKwh,
      waterLiter: waterHalfHourly[index],
    }
  })
}

function createSeries(days: number, step: number): UtilityChartPoint[] {
  return Array.from({ length: days }, (_, index) => ({
    timestamp: new Date(Date.UTC(2026, 8, index * step + 1, 0, 0)).toISOString(),
    electricityKwh: Number((1.15 + ((index * 7) % 12) * 0.17).toFixed(2)),
    waterLiter: 180 + ((index * 11) % 15) * 38,
  }))
}

export const MOCK_STUDENT_UTILITY_SUMMARIES: Record<string, UtilitySummary> = {
  '2026-09': {
    month: '2026-09',
    electricityKwh: 52.4,
    electricityCost: 124_200,
    electricityChangePercent: -12,
    waterM3: 8.6,
    waterCost: 86_000,
    waterChangePercent: 18,
    usageStatus: 'normal',
  },
  '2026-08': {
    month: '2026-08',
    electricityKwh: 59.5,
    electricityCost: 141_015,
    electricityChangePercent: 8,
    waterM3: 7.3,
    waterCost: 73_000,
    waterChangePercent: -6,
    usageStatus: 'normal',
  },
  '2026-07': {
    month: '2026-07',
    electricityKwh: 55.1,
    electricityCost: 130_587,
    electricityChangePercent: 5,
    waterM3: 7.8,
    waterCost: 78_000,
    waterChangePercent: 4,
    usageStatus: 'warning',
  },
}

export const MOCK_STUDENT_UTILITY_CHARTS: Record<UtilityChartRange, UtilityChartPoint[]> = {
  day: createDaySeries(),
  week: createSeries(7, 1),
  month: createSeries(15, 2),
}

function createMonthHistory(
  month: string,
  numberOfDays: number,
  electricityTotal: number,
  waterTotal: number,
  initialElectricityReading: number,
  initialWaterReading: number,
): UtilityConsumptionRecord[] {
  const electricityWeights = Array.from(
    { length: numberOfDays },
    (_, index) => 2.8 + ((index * 7) % 11) * 0.55,
  )
  const waterWeights = Array.from(
    { length: numberOfDays },
    (_, index) => 0.18 + ((index * 5) % 9) * 0.045,
  )
  const electricityWeightTotal = electricityWeights.reduce((sum, value) => sum + value, 0)
  const waterWeightTotal = waterWeights.reduce((sum, value) => sum + value, 0)
  let electricityReading = initialElectricityReading
  let waterReading = initialWaterReading

  return electricityWeights.map((weight, index) => {
    const day = index + 1
    const electricityUse = Number(((weight / electricityWeightTotal) * electricityTotal).toFixed(2))
    const waterUse = Number(((waterWeights[index] / waterWeightTotal) * waterTotal).toFixed(3))
    const electricityStart = electricityReading
    const waterStart = waterReading
    electricityReading += electricityUse
    waterReading += waterUse

    return {
      id: `utility-${month}-${day}`,
      date: `${month}-${String(day).padStart(2, '0')}`,
      electricityStartKwh: Number(electricityStart.toFixed(2)),
      electricityEndKwh: Number(electricityReading.toFixed(2)),
      electricityConsumptionKwh: electricityUse,
      electricityAmount: Math.round(electricityUse * 2370),
      electricityAverageKw: Number((electricityUse / 24).toFixed(2)),
      electricityPeakKw: Number((electricityUse * 0.14).toFixed(2)),
      waterStartM3: Number(waterStart.toFixed(3)),
      waterEndM3: Number(waterReading.toFixed(3)),
      waterConsumptionM3: waterUse,
      waterAmount: Math.round(waterUse * 10_000),
      waterAverageLiterPerHour: Number(((waterUse * 1000) / 24).toFixed(1)),
      waterPeakLiterPerHour: Number((waterUse * 1000 * 0.16).toFixed(1)),
    }
  })
}

export const MOCK_STUDENT_UTILITY_HISTORY: UtilityConsumptionRecord[] = [
  ...createMonthHistory('2026-07', 31, 55.1, 7.8, 1110.2, 301.4),
  ...createMonthHistory('2026-08', 31, 59.5, 7.3, 1165.3, 309.2),
  ...createMonthHistory('2026-09', 30, 52.4, 8.6, 1224.8, 316.5),
]

export const MOCK_STUDENT_UTILITY_COMPARISONS: UtilityComparison[] = [
  { metric: 'electricity', roomValue: 52.4, averageValue: 45, differencePercent: 16 },
  { metric: 'water', roomValue: 8.6, averageValue: 7, differencePercent: 23 },
]

export const MOCK_STUDENT_UTILITY_ALERTS: UtilityAlert[] = [
  {
    id: 'alert-electricity-rise',
    tone: 'danger',
    titleKey: 'electricityRise',
    descriptionKey: 'electricityRiseDescription',
    occurredAt: '2026-09-24T21:15:00+07:00',
  },
  {
    id: 'alert-water-rise',
    tone: 'warning',
    titleKey: 'waterRise',
    descriptionKey: 'waterRiseDescription',
    occurredAt: '2026-09-22T09:30:00+07:00',
  },
  {
    id: 'alert-no-leak',
    tone: 'info',
    titleKey: 'noLeak',
    descriptionKey: 'noLeakDescription',
    occurredAt: '2026-09-20T08:00:00+07:00',
  },
]
