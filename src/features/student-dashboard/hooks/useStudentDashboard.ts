import { useEffect, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import { isNotFoundError } from '../../../common/services/interceptor'
import { debtApi } from '../../bills/api/debt.api'
import { registrationApi } from '../../dormitory-registration/api/registration.api'
import { getStudentProfile } from '../../profile/api/profile.api'
import { residencyRecordApi } from '../../records/api/residency-record.api'
import { roomUtilityApi } from '../../room-utilities/api/room-utility.api'
import { studentRegulationApi } from '../../regulations/api/student-regulation.api'
import { studentUtilitiesApi } from '../../student-utilities/api/student-utilities.api'
import { dashboardDate, dashboardUsage, dashboardWindow } from '../utils/dashboard-usage'
import { useDashboardResource } from './useDashboardResource'

export function useStudentDashboard() {
  const { user } = useAuthStore()
  const [now, setNow] = useState(() => new Date())
  // Trang để mở qua ngày/tháng mới vẫn tính đúng tháng hiện tại theo giờ Việt Nam.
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
  const registrationAllowed = hasPermission(user, PERMISSIONS.REGISTRATION_READ)
  const profile = useDashboardResource(
    key,
    hasPermission(user, PERMISSIONS.STUDENT_READ),
    getStudentProfile,
  )
  const residence = useDashboardResource(key, hasPermission(user, PERMISSIONS.RESIDENCY_READ), () =>
    residencyRecordApi.getMine(),
  )
  // Đợt đăng ký và đơn hiện tại quyết định trạng thái trang chủ khi sinh viên chưa có phòng.
  const campaign = useDashboardResource(key, registrationAllowed, () =>
    registrationApi.getCurrentCampaign(),
  )
  const registration = useDashboardResource(key, registrationAllowed, () =>
    registrationApi.getMine(),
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
  // Server chưa có API nội quy cho sinh viên thì coi như chưa có văn bản, không báo lỗi trên trang chủ.
  const regulations = useDashboardResource(
    key,
    hasPermission(user, PERMISSIONS.REGULATION_READ),
    () =>
      studentRegulationApi
        .search({ size: 6 })
        .then((page) => page.content)
        .catch(() => []),
  )
  // Lịch chốt điện nước đang áp dụng; lỗi hoặc chưa cấu hình thì bỏ qua mốc chốt hóa đơn.
  const utilityPolicy = useDashboardResource(key, billingAllowed, () =>
    roomUtilityApi
      .policy()
      .then((policy) => policy.schedule)
      .catch(() => null),
  )
  useIotTelemetryRefresh(usage.reload)
  useNotifyRefresh(
    [
      '/student/debts',
      '/student/register-dorm',
      '/student/residency-record',
      '/student/check-in',
      '/student/utilities',
    ],
    () => {
      profile.reload()
      residence.reload()
      registration.reload()
      campaign.reload()
      debts.reload()
      payments.reload()
      usage.reload()
    },
  )
  return {
    profile,
    residence,
    campaign,
    registration,
    debts,
    payments,
    usage,
    regulations,
    utilityPolicy,
    now,
  }
}
