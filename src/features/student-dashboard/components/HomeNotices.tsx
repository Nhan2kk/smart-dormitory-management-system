import { BellRing, Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useNotificationStore } from '../../../app/store/notification.store'
import { Skeleton } from '../../../common/components/Motion'
import { formatDate } from '../../../common/utils/date'
import { SectionTitle } from './HomeKeyDates'

/** Ba thông báo mới nhất: dòng chưa đọc in đậm kèm chấm đỏ, ngày nằm trong nhãn bo tròn. */
export function HomeNotices() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const store = useNotificationStore()
  const latest = store.notifications.slice(0, 3)
  return (
    <section className="student-home-card flex flex-col p-5">
      <SectionTitle
        icon={<Megaphone size={20} />}
        title={t('studentPortal.home.notices')}
        action={
          <div className="flex shrink-0 items-center gap-3">
            {store.unreadCount > 0 && (
              <span className="student-home-count">{store.unreadCount}</span>
            )}
            <Link to={ROUTE_PATHS.studentNotifications} className="student-home-link">
              {t('studentPortal.home.viewAll')}
            </Link>
          </div>
        }
      />
      {store.loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-11 w-full rounded-xl" />
          ))}
        </div>
      ) : latest.length === 0 ? (
        <div className="text-app-muted my-auto flex flex-col items-center gap-2 py-4 text-sm">
          <BellRing size={22} />
          {t('studentPortal.home.noNotices')}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {latest.map((notice) => (
            <li key={notice.id}>
              <button
                type="button"
                onClick={() => {
                  void store.markAsRead(notice.id)
                  void navigate(
                    notice.targetPath?.startsWith('/student/')
                      ? notice.targetPath
                      : ROUTE_PATHS.studentNotifications,
                  )
                }}
                className={`student-home-notice ${notice.isRead ? '' : 'is-unread'}`}
              >
                <span className="student-home-notice-dot" />
                <span className="line-clamp-2 min-w-0 flex-1 text-sm">{notice.title}</span>
                <span className="student-home-notice-date">{formatDate(notice.sentAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
