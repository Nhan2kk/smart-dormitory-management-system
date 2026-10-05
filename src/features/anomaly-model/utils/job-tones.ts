import type { AnomalyRetrainJob } from '../../../common/types'

export const JOB_TONES: Record<AnomalyRetrainJob['status'], string> = {
  RUNNING: 'soft-warning',
  ACTIVATED: 'soft-success',
  REJECTED: 'soft-warning',
  FAILED: 'soft-danger',
  DRY_RUN: 'soft-secondary',
}
