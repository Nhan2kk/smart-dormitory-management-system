export type AnomalyModelSource = 'RETRAINED' | 'BUNDLED' | 'FALLBACK'
export type AnomalyRetrainStatus = 'RUNNING' | 'ACTIVATED' | 'REJECTED' | 'FAILED' | 'DRY_RUN'
export type AnomalyRetrainStage =
  | 'PREPARING_DATA'
  | 'LOADING_DATA'
  | 'TRAINING'
  | 'EVALUATING'
  | 'TRAINING_FULL'
  | 'ACTIVATING'
  | 'DONE'
export type AnomalyRetrainTrigger = 'UI_RETRAIN' | 'SCRIPT'

/** Chỉ số chính của một model (ML + luật, như hệ thống chạy thật). */
export interface AnomalyModelSummary {
  precision: number
  recall: number
  f1: number
  prAuc: number
  falseAlertsPerRoomDay: number
  medianDelayHours: number | null
  kindRecall: Record<string, number>
  mildRecall: number
  realFalseAlertsPerDay: number | null
  /** Số giờ dữ liệu thật đã chấm; ít hơn 7 ngày thì chỉ số trên dữ liệu thật chưa đủ tin cậy. */
  realEvaluatedHours?: number
  holdoutFalseAlertsPerRoomDay?: number | null
  confusion?: { tp: number; fp: number; fn: number; tn: number }
}

export interface AnomalyGateCheck {
  code: string
  kind?: string
  value: number | null
  limit: number
  passed: boolean
}

export interface AnomalyTrainConfig {
  n_estimators: number
  max_samples: number | string
  max_features: number
  band_margin: number
  real_weight: number
  seed: number
}

export interface AnomalyTrainingData {
  samples: number
  rooms: number
  bySource?: Record<string, number> | null
  trainHoursBySource?: Record<string, number> | null
  byOccupancy?: Record<string, number> | null
  timeRange?: { from: string; to: string } | null
  telemetry?: {
    scanned?: number
    kept?: number
    keptBySource?: Record<string, number>
    excluded?: Record<string, number>
    relearnedFalseAlarmHours?: number
    rooms?: number
    firstTimestamp?: string | null
    lastTimestamp?: string | null
    warning?: string
  } | null
  warning?: string | null
}

export interface AnomalyKindMetrics {
  events: number
  recall: number
  hourRecall: number
  medianDelayHours: number | null
  severity: 'NORMAL' | 'MILD'
}

/** Chỉ số tổng thể của một phương pháp trong báo cáo đánh giá. */
export interface AnomalyOverallMetrics {
  precision: number
  recall: number
  f1: number
  prAuc: number
  falseAlertsPerRoomDay: number
  falseAlertEpisodes: number
  alertEpisodes: number
  events: number
  detectedEvents: number
  hourRecall: number
  medianDelayHours: number | null
  confusion: { tp: number; fp: number; fn: number; tn: number }
}

export interface AnomalyPrPoint {
  threshold: number
  precision: number
  recall: number
}

/** Báo cáo đánh giá đầy đủ (``metrics.evaluate_detailed`` ở AI service). */
export interface AnomalyEvaluationReport {
  modelVersion: string
  threshold: number
  note?: string
  evaluatedHours: { normal: number; anomalous: number }
  overall: Record<'ml' | 'combined', AnomalyOverallMetrics>
  mildSensitivity?: Record<'ml' | 'combined', AnomalyOverallMetrics>
  falseAlertsBySplit?: Record<'ml' | 'combined', Record<string, number>>
  byKind: Record<'ml' | 'combined', Record<string, AnomalyKindMetrics>>
  falseAlertsByOccupancy?: Record<'ml' | 'combined', Record<string, number>>
  falseAlertsBySource?: Record<'ml' | 'combined', Record<string, number>>
  prCurve: Record<'ml' | 'combined', AnomalyPrPoint[]>
  /** Dữ liệu biểu đồ; báo cáo do bản AI cũ tạo không có trường này. */
  charts?: AnomalyEvaluationCharts
}

export type AnomalyEvaluationMethod = 'ml' | 'combined'

export interface AnomalyRocCurve {
  auc: number | null
  points: { fpr: number; tpr: number }[]
}

export interface AnomalyScoreBin {
  from: number
  to: number
  normal: number
  anomalous: number
}

export interface AnomalyThresholdPoint {
  threshold: number
  precision: number
  recall: number
  f1: number
}

export type AnomalyConfidenceMetric =
  'precision' | 'recall' | 'f1' | 'prAuc' | 'rocAuc' | 'falseAlertsPerRoomDay'

export interface AnomalyConfidence {
  iterations: number
  level: number
  methods: Record<
    AnomalyEvaluationMethod,
    {
      point: Record<AnomalyConfidenceMetric, number>
      interval: Record<AnomalyConfidenceMetric, { low: number; high: number }>
    }
  >
}

/** Dữ liệu biểu đồ đánh giá (``chart_data.EvaluationChartData`` ở AI service). */
export interface AnomalyEvaluationCharts {
  rocCurve: Record<AnomalyEvaluationMethod, AnomalyRocCurve>
  scoreHistogram: { threshold: number; bins: AnomalyScoreBin[] }
  thresholdSweep: AnomalyThresholdPoint[]
  confidence: AnomalyConfidence | null
}

export interface AnomalyRetrainJob {
  id: string
  trigger?: AnomalyRetrainTrigger | null
  status: AnomalyRetrainStatus
  stage: AnomalyRetrainStage | null
  requestedBy: string | null
  startedAt: string
  finishedAt: string | null
  durationSeconds?: number | null
  previousVersion: string | null
  candidateVersion: string | null
  activeVersion: string | null
  message: string | null
  gateReasons: string[]
  gateChecks?: AnomalyGateCheck[]
  data: AnomalyTrainingData | null
  config?: AnomalyTrainConfig | null
  trainingMode?: string | null
  metrics: {
    candidate: AnomalyModelSummary
    current: AnomalyModelSummary | null
    selection?: AnomalyModelSummary
  } | null
  evaluation?: {
    candidate: AnomalyEvaluationReport | null
    current: AnomalyEvaluationReport | null
  } | null
  selection?: {
    configsTried: number
    grid?: Record<string, (number | string)[]>
    selectionSeed?: number
    stabilitySeeds?: number[]
    top: { config: AnomalyTrainConfig; summary: AnomalyModelSummary; violations: number }[]
    stability: {
      config: AnomalyTrainConfig
      runs?: number
      f1Mean: number
      f1Std: number
      precisionMean?: number
      recallMean?: number
      falseAlertsMean?: number
      mildRecallMean?: number
      allRunsPass: boolean
      stable: boolean
    }[]
  } | null
  environment?: { profileVersion?: string; libraries?: Record<string, string> } | null
  artifacts?: Record<string, { file: string; sha256: string; input_dim: number }> | null
  feedback?: { falseAlarms: number; trueIncidents: number } | null
}

export interface AnomalyModelStatus {
  activeVersion: string
  source: AnomalyModelSource
  createdAt: string | null
  verified: boolean
  summary: AnomalyModelSummary | null
  trainConfig: AnomalyTrainConfig | null
  trainingMode: string | null
  dataset: {
    rooms?: number
    series?: number
    samples_by_source?: Record<string, number>
    train_hours_by_source?: Record<string, number>
    train_samples_by_occupancy?: Record<string, number>
    time_range?: { from: string; to: string }
  } | null
  retrainEnabled: boolean
  versions: { version: string; createdAt: string | null; active: boolean }[]
  job: AnomalyRetrainJob | null
  /** Lượt đánh giá lại model đang chạy (không train) gần nhất; AI bản cũ không có trường này. */
  evaluationJob?: AnomalyReevaluationJob | null
}

export interface AnomalyReevaluationJob {
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED'
  modelVersion: string
  requestedBy: string | null
  startedAt: string
  finishedAt: string | null
  message: string | null
}

/** Kết quả AI so báo cáo đánh giá với file model đang chạy (phiên bản + sha256). */
export type AnomalyEvaluationModelCheck = 'MATCH' | 'MISMATCH' | 'UNSTAMPED'

export interface AnomalyEvaluatedModel {
  modelVersion: string
  /** Tên file model → sha256 */
  artifacts: Record<string, string>
}

export interface AnomalyModelEvaluation {
  modelVersion: string
  modelCheck: AnomalyEvaluationModelCheck
  evaluatedModel?: AnomalyEvaluatedModel | null
  evaluatedAt?: string | null
  /** null khi báo cáo không khớp model đang chạy (MISMATCH) */
  summary: AnomalyModelSummary | null
  report: AnomalyEvaluationReport | null
}

export interface AnomalyVerdictSummary {
  trueIncidents: number
  falseAlarms: number
  unknown: number
  total: number
  precision: number | null
  enoughData: boolean
}

export interface AnomalyRealAccuracy {
  last7Days: AnomalyVerdictSummary
  last30Days: AnomalyVerdictSummary
  allTime: AnomalyVerdictSummary
  byModelVersion: (AnomalyVerdictSummary & { modelVersion: string })[]
  minimumVerdicts: number
}

export type AnomalyTestSetType = 'NORMAL' | 'SCENARIOS'
export type AnomalyTestSetUsage = 'SELECTION' | 'INDEPENDENT'

/** Một phòng (chuỗi giờ liên tục) trong tập test. */
export interface AnomalyTestSeriesInfo {
  room: string
  source: string
  occupants: number
  hours: number
  from: string
  to: string
  anomalyType: string | null
  severity: 'NORMAL' | 'MILD'
  anomalousHours: number
  eventStart: string | null
}

export interface AnomalyTestSetInfo {
  type: AnomalyTestSetType
  usedIn: AnomalyTestSetUsage
  seed: number | null
  file: string
  sizeBytes: number
  sha256: string
  hours: number
  evaluatedHours: number
  rooms: number
  anomalousHours: number
  eventsByKind: Record<string, number>
  hoursBySource: Record<string, number>
  series: AnomalyTestSeriesInfo[]
}

export interface AnomalyTestSets {
  exportedAt: string
  sets: Record<string, AnomalyTestSetInfo>
}

/** Một giờ của tập test, đã được model đang chạy chấm điểm. */
export interface AnomalyTestHour {
  timestamp: string
  occupants: number
  consumptionKwh: number
  peakPowerW: number
  minVoltageV: number
  consumptionLiters: number
  avgFlowRateLpm: number
  activeMinutes: number
  isAnomaly: boolean
  anomalyType: string | null
  evaluated: boolean
  electricRisk: number
  waterRisk: number
  risk: number
  mlAlert: boolean
  combinedAlert: boolean
  reasons: string[]
}

export interface AnomalyTestSeriesResult {
  set: string
  room: string
  modelVersion: string
  rows: AnomalyTestHour[]
  summary: {
    hours: number
    anomalousHours: number
    detected: boolean | null
    detectedHours: number
    delayHours: number | null
    normalHours: number
    falseAlertHours: number
    maxNormalRisk: number | null
  }
}

/** Cách model chấm điểm, train, test và cổng chất lượng (lấy từ hằng số trong code AI). */
export interface AnomalyMethodology {
  scoring: {
    threshold: number
    historyHours: number
    calibrationRisks: Record<string, number>
    rangeMargin: number
    features: { electricity: string[]; water: string[] }
  }
  data: {
    sources: string[]
    syntheticRooms: number
    syntheticDays: number
    incidentRisk: number
    incidentPaddingHours: number
  }
  training: {
    trainFraction: number
    calibrationFraction: number
    testFraction: number
    cvFolds: number
    grid: Record<string, (number | string)[]>
    gridSize: number
    topForStability: number
    stabilitySeeds: number[]
    maxF1Std: number
  }
  evaluation: {
    selectionSeed: number
    independentSeed: number
    eventsPerKind: number
    kinds: string[]
    mildKinds: string[]
    scenarioDays: number
    scenarioWarmupDays: number
    postEventIgnoredHours: number
    independentRooms: number
    independentDays: number
    independentWarmupDays: number
  }
  gate: {
    maxFalseAlertsPerRoomDay: number
    minPrecision: number
    minKindRecall: number
    maxMedianDelayHours: number
    maxNewRoomFalseAlertsPerRoomDay: number
    maxRealFalseAlertsPerDay: number
    minRealEvaluatedHours: number
    compareTolerance: number
  }
}
