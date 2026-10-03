export type AnomalyModelSource = 'RETRAINED' | 'BUNDLED' | 'FALLBACK'
export type AnomalyRetrainStatus = 'RUNNING' | 'ACTIVATED' | 'REJECTED' | 'FAILED'
export type AnomalyRetrainStage =
  'PREPARING_DATA' | 'LOADING_DATA' | 'TRAINING' | 'EVALUATING' | 'ACTIVATING' | 'DONE'

export interface AnomalyModelSummary {
  maxFalseAlertsPerRoomDay: number
  falseAlertsBeforeEventPerRoomDay: number
  eventRecall: Record<string, number>
  combinedEventRecall: Record<string, number>
}

export interface AnomalyRetrainJob {
  id: string
  status: AnomalyRetrainStatus
  stage: AnomalyRetrainStage | null
  requestedBy: string | null
  startedAt: string
  finishedAt: string | null
  previousVersion: string | null
  candidateVersion: string | null
  activeVersion: string | null
  message: string | null
  gateReasons: string[]
  data: {
    samples: number
    rooms: number
    warning: string | null
  } | null
  metrics: {
    candidate: AnomalyModelSummary
    current: AnomalyModelSummary | null
  } | null
}

export interface AnomalyModelStatus {
  activeVersion: string
  source: AnomalyModelSource
  createdAt: string | null
  verified: boolean
  summary: AnomalyModelSummary | null
  retrainEnabled: boolean
  versions: { version: string; createdAt: string | null; active: boolean }[]
  job: AnomalyRetrainJob | null
}
