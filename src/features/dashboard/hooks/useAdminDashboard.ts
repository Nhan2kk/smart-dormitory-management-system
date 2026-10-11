import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { AdminDashboardData, AdminDashboardRange } from '../../../common/types'
import { adminDashboardApi } from '../api/admin-dashboard.api'

/** Dữ liệu rỗng hiển thị trước lần tải đầu hoặc khi API lỗi (các giá trị về 0, danh sách trống). */
export function createEmptyAdminDashboard(range: AdminDashboardRange): AdminDashboardData {
  return {
    updatedAt: new Date().toISOString(),
    range,
    campaign: null,
    snapshot: {
      residents: 0,
      capacity: 0,
      vacantBeds: 0,
      maintenanceBeds: 0,
      overdueAmount: 0,
      overdueStudents: 0,
    },
    revenue: 0,
    previousRevenue: 0,
    utilityAvailable: true,
    trend: [],
    buildings: [],
    pendingTasks: [],
    payments: { paid: 0, pending: 0, overdue: 0 },
    openIncidentCount: 0,
    incidents: [],
  }
}

/** Tải tổng quan dashboard theo khoảng lọc; bỏ qua kết quả của request cũ khi đổi bộ lọc liên tục. */
export function useAdminDashboard(range: AdminDashboardRange) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [data, setData] = useState<AdminDashboardData>(() => createEmptyAdminDashboard(range))
  const [loading, setLoading] = useState(true)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true)
    try {
      const overview = await adminDashboardApi.getOverview(range)
      if (current === requestId.current) setData(overview)
    } catch {
      if (current === requestId.current) notify(t('dashboard.admin.loadFailed'), 'error')
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [range, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  return { data, loading, reload: load }
}
