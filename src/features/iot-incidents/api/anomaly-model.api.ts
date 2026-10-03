import { httpClient } from '../../../common/services/axios'
import type { AnomalyModelStatus, AnomalyRetrainJob } from '../../../common/types'

export const anomalyModelApi = {
  getStatus(): Promise<AnomalyModelStatus> {
    return httpClient<AnomalyModelStatus>('/management/ai/anomaly-models/status', {
      method: 'POST',
    })
  },

  /** Train lại ở nền; AI tự áp dụng model mới nếu đạt cổng chất lượng. */
  retrain(): Promise<AnomalyRetrainJob> {
    return httpClient<AnomalyRetrainJob>('/management/ai/anomaly-models/retrain', {
      method: 'POST',
    })
  },
}
