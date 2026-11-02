import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { useTranslation } from 'react-i18next'
import { PageSkeleton, Skeleton } from '../../../common/components/Motion'
import type { CheckInView } from '../utils/check-in-view'
import './check-in-overview.css'

const CARD = 'border-app-border bg-surface rounded-xl border'

/**
 * Khung chờ của màn trạng thái nhận phòng, dùng cùng lưới/kích thước với `CheckInStatusOverview`:
 * thẻ trạng thái (biểu tượng, tiêu đề, mô tả, 3 bước, nút), thẻ chỗ ở (khi đã nhận phòng hoặc đơn
 * đang xử lý) và hàng 3 thẻ dưới cùng.
 */
export function CheckInOverviewSkeleton({ view }: { view: Exclude<CheckInView, 'pending'> }) {
  const { t } = useTranslation()
  const hasPlace = view !== 'notRegistered'
  return (
    <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      <header className="flex h-14 shrink-0 items-center">
        <StudentSectionHeader itemId="check-in" title={t('checkIn.title')} />
      </header>

      <section
        className={`${CARD} ci-hero flex shrink-0 flex-col items-center px-5 pt-7 pb-8 sm:px-10`}
      >
        <Skeleton className="h-[88px] w-[88px] rounded-full" />
        <Skeleton className="mt-5 h-5 w-56" />
        <div className="mt-3 flex w-full max-w-xl flex-col items-center gap-2">
          <Skeleton className="h-3.5 w-11/12" />
          {view !== 'checkedIn' && <Skeleton className="h-3.5 w-2/3" />}
        </div>
        <div className="mt-6 flex w-full max-w-xl items-start">
          {[0, 1, 2].map((index) => (
            <div key={index} className={`flex items-start ${index < 2 ? 'flex-1' : ''}`}>
              <div className="flex w-20 flex-col items-center gap-2">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-3.5 w-14" />
              </div>
              {index < 2 && <span className="bg-app-border mt-[17px] h-0.5 flex-1 rounded-full" />}
            </div>
          ))}
        </div>
        <Skeleton className="mt-6 h-12 w-48 rounded-xl" />
      </section>

      {hasPlace && (
        <section className={`${CARD} shrink-0 p-4 sm:p-5`}>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="border-app-border flex items-center gap-3 rounded-xl border px-3 py-3"
              >
                <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
            ))}
          </div>
          {view === 'checkedIn' && (
            <div className="border-app-border mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="flex items-center gap-3 sm:px-3">
                  <Skeleton className="h-[18px] w-[18px] shrink-0" />
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="ml-auto h-4 w-24" />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid shrink-0 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${CARD} flex items-center gap-4 p-4`}>
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
          </div>
        ))}
      </section>
    </PageSkeleton>
  )
}
