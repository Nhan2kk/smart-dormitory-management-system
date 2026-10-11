import { httpClient } from '../../../common/services/axios'
import type {
  AdminDashboardApiResponse,
  AdminDashboardData,
  AdminDashboardRange,
} from '../../../common/types'
import { appConfig } from '../../../config'
import { createMockAdminDashboard } from '../../../mocks/dashboard.mock'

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
      pendingTasks: data.pendingTasks ?? [],
      incidents: data.incidents ?? [],
    }
  },
}
