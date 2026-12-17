import './student-dashboard.css'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../../app/store/auth.store'
import { Skeleton } from '../../../common/components/Motion'
import { EditorialHeading } from '../components/EditorialHeading'
import { HomeFaq } from '../components/HomeFaq'
import { HomeHero } from '../components/HomeHero'
import { HomeKeyDates } from '../components/HomeKeyDates'
import { HomeNotices } from '../components/HomeNotices'
import { HomeQuickActions } from '../components/HomeQuickActions'
import { HomeRegulations } from '../components/HomeRegulations'
import { HomeSideCard } from '../components/HomeSideCard'
import { HomeUtilities } from '../components/HomeUtilities'
import { useStudentDashboard } from '../hooks/useStudentDashboard'
import { dashboardDate } from '../utils/dashboard-usage'
import { homeKeyDates, nextUtilityCutoff } from '../utils/home-dates'
import { eligibleYears, hasOpenCampaign, studentHomeState } from '../utils/home-state'

/** Trang chủ cổng sinh viên: hero theo trạng thái lưu trú, tiện ích nhanh, thông báo, điện nước. */
export function StudentDashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const {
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
  } = useStudentDashboard()
  const loading = residence.pending || registration.pending || campaign.pending
  const state = studentHomeState(residence.data, registration.data, campaign.data)
  const name = profile.data?.fullName || user?.fullName || t('studentDashboard.studentFallback')
  const keyDates = homeKeyDates({
    campaign: campaign.data,
    debts: payments.data?.content ?? [],
    residence: residence.data,
    // Mốc chốt hóa đơn điện nước chỉ có nghĩa khi sinh viên đang có phòng.
    utilityCutoff:
      state === 'resident' && utilityPolicy.data
        ? nextUtilityCutoff(utilityPolicy.data, now)
        : null,
    today: dashboardDate(now),
  })

  return (
    <article className="student-home">
      <HomeHero
        state={state}
        loading={loading}
        name={name}
        // Ảnh theo phiên đăng nhập (như header): đổi/gỡ ảnh là trang chủ đổi theo ngay.
        avatarUrl={user?.avatarUrl ?? undefined}
        residence={residence.data}
        residencyStatus={profile.data?.residencyStatus ?? null}
        yearOfStudy={campaign.data?.yearOfStudy ?? null}
        years={eligibleYears(campaign.data)}
        campaignOpen={hasOpenCampaign(campaign.data)}
        debts={debts.data}
        // Đang ở thì mốc đăng ký đợt mới ít liên quan: ưu tiên mốc của phòng/khoản phí.
        nextDate={
          (state === 'resident' ? keyDates.find((item) => item.path !== 'register') : null) ??
          keyDates[0] ??
          null
        }
        now={now}
      />
      {/* Chưa biết trạng thái thì giữ chỗ bằng khối xám, tránh hiện tạm nội dung của trạng thái khác. */}
      {loading ? (
        <Skeleton className="h-[92px] w-full rounded-[18px]" />
      ) : (
        <HomeQuickActions state={state} debts={debts.data} />
      )}
      <div className="student-home-bottom">
        <HomeNotices />
        {loading ? (
          <>
            <Skeleton className="min-h-[200px] w-full rounded-[18px]" />
            <Skeleton className="min-h-[200px] w-full rounded-[18px]" />
          </>
        ) : (
          <>
            <HomeUtilities state={state} usage={usage} now={now} />
            <HomeSideCard state={state} debts={debts} payments={payments} />
          </>
        )}
      </div>

      {/* Phần bên dưới màn hình đầu: mốc thời gian, nội quy và câu hỏi thường gặp. */}
      <section className="student-home-editorial">
        <EditorialHeading title={t('studentPortal.home.sections.title')} />
        <div className="student-home-more-grid">
          <HomeKeyDates
            loading={loading || payments.pending || utilityPolicy.pending}
            now={now}
            items={keyDates}
          />
          {regulations.allowed && (
            <HomeRegulations items={regulations.data ?? []} loading={regulations.pending} />
          )}
        </div>
      </section>
      <HomeFaq />
    </article>
  )
}
