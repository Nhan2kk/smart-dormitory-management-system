import { httpClient } from '../../../common/services/axios'
import type {
  AnomalyMethodology,
  AnomalyModelEvaluation,
  AnomalyModelStatus,
  AnomalyRealAccuracy,
  AnomalyReevaluationJob,
  AnomalyRetrainJob,
  AnomalyTestSeriesResult,
  AnomalyTestSets,
} from '../../../common/types'

const BASE = '/management/ai/anomaly-models'

export const anomalyModelApi = {
  getStatus(): Promise<AnomalyModelStatus> {
    return httpClient<AnomalyModelStatus>(`${BASE}/status`, { method: 'POST' })
  },

  /** Báo cáo độ tin cậy đầy đủ của model đang chạy. */
  getEvaluation(): Promise<AnomalyModelEvaluation> {
    return httpClient<AnomalyModelEvaluation>(`${BASE}/evaluation`, { method: 'POST' })
  },

  /** Lịch sử các lượt train (mới nhất trước, không kèm báo cáo chi tiết). */
  listJobs(limit = 100): Promise<AnomalyRetrainJob[]> {
    return httpClient<AnomalyRetrainJob[]>(`${BASE}/jobs`, {
      method: 'POST',
      body: JSON.stringify({ limit }),
    })
  },

  /** Toàn bộ thông tin một lượt train, gồm báo cáo đánh giá. */
  getJob(id: string): Promise<AnomalyRetrainJob> {
    return httpClient<AnomalyRetrainJob>(`${BASE}/jobs/details`, {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  /** Độ chính xác thực tế từ kết luận của nhân viên khi đóng sự cố. */
  getRealAccuracy(): Promise<AnomalyRealAccuracy> {
    return httpClient<AnomalyRealAccuracy>(`${BASE}/real-accuracy`, { method: 'POST' })
  },

  /** Cách model chấm điểm, train, test và cổng chất lượng. */
  getMethodology(): Promise<AnomalyMethodology> {
    return httpClient<AnomalyMethodology>(`${BASE}/methodology`, { method: 'POST' })
  },

  /** Các tập test dùng để đo độ tin cậy: tóm tắt và danh sách phòng. */
  getTestSets(): Promise<AnomalyTestSets> {
    return httpClient<AnomalyTestSets>(`${BASE}/test-sets`, { method: 'POST' })
  },

  /** Các giờ của một phòng trong tập test, kèm điểm model đang chạy chấm. */
  getTestSeries(set: string, room: string): Promise<AnomalyTestSeriesResult> {
    return httpClient<AnomalyTestSeriesResult>(`${BASE}/test-sets/series`, {
      method: 'POST',
      body: JSON.stringify({ set, room }),
    })
  },

  /** File tập test (gzip, mỗi dòng một phòng). */
  downloadTestSet(set: string): Promise<Blob> {
    return httpClient<Blob>(`${BASE}/test-sets/download`, {
      method: 'POST',
      body: JSON.stringify({ set }),
      responseType: 'blob',
    })
  },

  /** Đánh giá lại model đang chạy ở nền (không train) để có báo cáo và biểu đồ mới. */
  refreshEvaluation(): Promise<AnomalyReevaluationJob> {
    return httpClient<AnomalyReevaluationJob>(`${BASE}/evaluation/refresh`, { method: 'POST' })
  },

  /** Train lại ở nền; AI tự áp dụng model mới nếu đạt cổng chất lượng. */
  retrain(): Promise<AnomalyRetrainJob> {
    return httpClient<AnomalyRetrainJob>(`${BASE}/retrain`, { method: 'POST' })
  },
}
