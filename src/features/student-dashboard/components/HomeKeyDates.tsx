import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { Skeleton } from '../../../common/components/Motion'
import { daysUntil } from '../../../common/utils/date'
import type { HomeKeyDate } from '../utils/home-dates'

const PATHS: Record<HomeKeyDate['path'], string> = {
  register: ROUTE_PATHS.studentRegisterDorm,
  debts: ROUTE_PATHS.studentDebts,
  residency: ROUTE_PATHS.studentResidencyRecord,
  utilityBills: ROUTE_PATHS.studentRoomUtilityBills,
}

/** Danh sách mốc thời gian sắp tới: ô ngày/tháng bên trái, tên mốc và số ngày còn lại. */
export function HomeKeyDates({
  items,
  loading,
  now,
}: {
  items: HomeKeyDate[]
  loading: boolean
  now: Date
}) {
  const { t } = useTranslation()
  return (
    <section className="student-home-card flex flex-col p-5">
      <SectionTitle
        title={t('studentPortal.home.dates.title')}
      />
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-app-muted my-auto py-6 text-center text-sm">
          {t('studentPortal.home.dates.empty')}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const [year, month, dayOfMonth] = item.date.slice(0, 10).split('-')
            const left = daysUntil(item.date, now)
            return (
              <li key={item.key}>
                <Link to={PATHS[item.path]} className="student-home-date">
                  <span className="student-home-date-badge">
                    <span className="text-[15px] leading-4 font-bold">{dayOfMonth}</span>
                    <span className="mt-0.5 text-[9px] leading-3 font-medium opacity-85">
                      {month}/{year}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-app block text-sm font-semibold">
                      {t(`studentPortal.home.dates.${item.kind}`)}
                    </span>
                    {item.subject && (
                      <span className="text-app-muted block truncate text-[13px]">
                        {item.subject}
                      </span>
                    )}
                  </span>
                  {left !== null && (
                    <span className={`student-home-date-left ${left <= 3 ? 'is-soon' : ''}`}>
                      {left === 0
                        ? t('studentPortal.home.dates.today')
                        : t('studentPortal.home.dates.inDays', { count: left })}
                    </span>
                  )}
                  <ChevronRight size={16} className="text-app-muted shrink-0" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** Tiêu đề khối dùng chung cho các phần bên dưới trang chủ. */
export function SectionTitle({
  icon,
  title,
  hint,
  action,
}: {
  /** Biểu tượng cạnh tiêu đề; bỏ trống thì chỉ hiện chữ. */
  icon?: ReactNode
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      {icon && <span className="student-home-section-icon">{icon}</span>}
      <div className="min-w-0 flex-1">
        <h2 className="text-app text-lg leading-6 font-bold">{title}</h2>
        {hint && <p className="text-app-muted text-[13px]">{hint}</p>}
      </div>
      {action}
    </div>
  )
}
