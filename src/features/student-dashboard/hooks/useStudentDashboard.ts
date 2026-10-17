import { useEffect, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import { debtApi } from '../../bills/api/debt.api'
import { getStudentProfile } from '../../profile/api/profile.api'
import { residencyRecordApi } from '../../records/api/residency-record.api'
import { studentUtilitiesApi } from '../../student-utilities/api/student-utilities.api'
import { isNotFoundError } from '../../../common/services/interceptor'
import { dashboardDate, dashboardUsage, dashboardWindow } from '../utils/dashboard-usage'
import { useDashboardResource } from './useDashboardResource'

export function useStudentDashboard() {
  const { user } = useAuthStore()
  const [now, setNow] = useState(() => new Date())
  // Trang để mở qua ngày mới vẫn cập nhật hạn ở và khung 7 ngày theo giờ Việt Nam.
  useEffect(() => {
    const refreshTime = () => setNow(new Date())
    const timer = window.setInterval(refreshTime, 60_000)
    window.addEventListener('focus', refreshTime)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshTime)
    }
  }, [])
  const key = user?.id ?? ''
  const billingAllowed = hasPermission(user, PERMISSIONS.BILL_READ)
  const profile = useDashboardResource(
    key,
    hasPermission(user, PERMISSIONS.STUDENT_READ),
    getStudentProfile,
  )
  const residence = useDashboardResource(key, hasPermission(user, PERMISSIONS.RESIDENCY_READ), () =>
    residencyRecordApi.getMine(),
  )
  const debts = useDashboardResource(key, billingAllowed, () => debtApi.summary())
  const payments = useDashboardResource(key, billingAllowed, () =>
    debtApi.search({ page: 0, size: 3, group: 'outstanding' }),
  )
  const usage = useDashboardResource(`${key}:${dashboardDate(now)}`, billingAllowed, async () => {
    const { months } = dashboardWindow(now)
    try {
      const data = await Promise.all(months.map((month) => studentUtilitiesApi.getMonth(month)))
      return dashboardUsage(data, now)
    } catch (error) {
      // Chưa có phòng lưu trú thì API trả 404: đây là dữ liệu rỗng, không phải số đo bằng 0.
      if (isNotFoundError(error)) return null
      throw error
    }
  })
  useIotTelemetryRefresh(usage.reload)
  useNotifyRefresh(
    ['/student/debts', '/student/requests', '/student/residency-record', '/student/utilities'],
    () => {
      residence.reload()
      debts.reload()
      payments.reload()
      usage.reload()
    },
  )
  return { profile, residence, debts, payments, usage, now }
}
