import { httpClient } from '../../../common/services/axios'
import type {
  AdminDashboardApiResponse,
  AdminDashboardData,
  AdminDashboardPendingTaskId,
  AdminDashboardRange,
} from '../../../common/types'
import { appConfig } from '../../../config'
import { createMockAdminDashboard } from '../../../mocks/dashboard.mock'

const PENDING_TASK_IDS: AdminDashboardPendingTaskId[] = [
  'roomTransfers',
  'roomCheckouts',
  'maintenance',
  'expiringRecords',
]

export const adminDashboardApi = {
  /** Tổng quan dashboard admin theo khoảng thời gian đang lọc. */
  async getOverview(range: AdminDashboardRange): Promise<AdminDashboardData> {
    if (appConfig.useMockData) return createMockAdminDashboard(range)

    const response = await httpClient<AdminDashboardApiResponse>('/management/dashboard/overview', {
      method: 'POST',
      body: JSON.stringify({ from: range.from, to: range.to }),
    })
    const { generatedAt, from, to, granularity, ...data } = response
    return {
      ...data,
      updatedAt: generatedAt,
      range: { period: range.period, from, to, granularity },
      trend: data.trend ?? [],
      buildings: data.buildings ?? [],
      // Chỉ giữ các loại việc dashboard hiển thị (BE cũ có thể còn trả thêm loại khác).
      pendingTasks: (data.pendingTasks ?? []).filter((task) => PENDING_TASK_IDS.includes(task.id)),
      incidents: data.incidents ?? [],
    }
  },
}
