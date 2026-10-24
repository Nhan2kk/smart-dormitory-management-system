import { CalendarClock, ChevronRight, LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardTermAlerts } from '../../../common/types'
import { formatYmd } from '../../../common/utils/stayTerm'

/**
 * Cảnh báo kỳ lưu trú: kỳ sắp kết thúc mà chưa có đợt đăng ký kỳ sau (nút "Tạo đợt kỳ sau") và yêu cầu trả phòng
 * Hết kỳ chưa kiểm tra. Không có cảnh báo thì không hiển thị gì.
 */
export function StayTermAlerts({ alerts }: { alerts?: AdminDashboardTermAlerts | null }) {
  const { t } = useTranslation()
  if (!alerts) return null
  const ending = alerts.endingWithoutNextCampaign ?? []
  if (!ending.length && !alerts.uninspectedTermEndCount) return null

  return (
    <div className="grid shrink-0 gap-2 md:grid-cols-2">
      {ending.map((term) => (
        <div
          key={term.campaignId}
          className="soft-warning flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5"
        >
          <CalendarClock size={18} className="shrink-0" />
          <p className="min-w-0 flex-1 text-[13px]">
            {t('dashboard.admin.termAlerts.endingWithoutNext', {
              name: term.name,
              date: formatYmd(term.stayEndDate),
              days: term.daysLeft,
            })}
          </p>
          <Link
            to={`${ROUTE_PATHS.registrationCampaigns}?nextOf=${term.campaignId}`}
            className="bg-surface text-primary shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold"
          >
            {t('registrationCampaign.stayTerm.createNext')}
          </Link>
        </div>
      ))}
      {alerts.uninspectedTermEndCount > 0 && (
        <Link
          to={`${ROUTE_PATHS.roomCheckoutRequests}?requestType=term_end`}
          className={`${alerts.overdueTermEndCount > 0 ? 'soft-danger' : 'soft-warning'} flex items-center gap-3 rounded-xl px-3 py-2.5`}
        >
          <LogOut size={18} className="shrink-0" />
          <p className="min-w-0 flex-1 text-[13px]">
            {t('dashboard.admin.termAlerts.uninspected', {
              count: alerts.uninspectedTermEndCount,
              overdue: alerts.overdueTermEndCount,
            })}
          </p>
          <ChevronRight size={16} className="shrink-0" />
        </Link>
      )}
    </div>
  )
}
