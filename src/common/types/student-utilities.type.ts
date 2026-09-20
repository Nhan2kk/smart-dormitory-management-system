export type UtilityMetric = 'electricity' | 'water'

export type UtilityChartRange = 'day' | 'week' | 'month'

export type UtilityChartPoint = {
  timestamp: string
  electricityKwh: number
  waterLiter: number
}

export type UtilitySummary = {
  month: string
  electricityKwh: number
  electricityCost: number
  electricityChangePercent: number
  waterM3: number
  waterCost: number
  waterChangePercent: number
  usageStatus: 'normal' | 'warning'
}

export type UtilityConsumptionRecord = {
  id: string
  date: string
  electricityStartKwh: number
  electricityEndKwh: number
  electricityConsumptionKwh: number
  electricityAmount: number
  electricityAverageKw: number
  electricityPeakKw: number
  waterStartM3: number
  waterEndM3: number
  waterConsumptionM3: number
  waterAmount: number
  waterAverageLiterPerHour: number
  waterPeakLiterPerHour: number
}

export type UtilityComparison = {
  metric: UtilityMetric
  roomValue: number
  averageValue: number
  differencePercent: number
}

export type UtilityAlert = {
  id: string
  tone: 'danger' | 'warning' | 'info'
  titleKey: string
  descriptionKey: string
  occurredAt: string
}
