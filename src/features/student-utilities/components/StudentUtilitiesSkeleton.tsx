import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import type { UtilityMetric } from '../../../common/types'
import { UtilityCalendar } from './UtilityCalendar'
import { UtilityMonthlyOverview } from './UtilityMonthlyOverview'
import { RoomUtilityPolicyPanel } from '../../room-utilities/components/RoomUtilityPolicyPanel'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components/Motion'

const card = 'border-app-border bg-surface rounded-xl border'

/**
 * Khung tải toàn trang điện nước (wireframe): header, dòng thông báo giá, 4 thẻ số liệu, thẻ hóa đơn
 * phòng bên trái, lịch tiêu thụ và thẻ quy định bên phải. Dùng cùng lưới/kích thước với màn thật để
 * khi có dữ liệu trang không bị nhảy. Đặt bên trong khung gốc của trang (để giữ chiều cao đã tính).
 */
export function StudentUtilitiesSkeleton({
  month,
  metric,
  locale,
}: {
  month: string
  metric: UtilityMetric
  locale: string
}) {
  const { t } = useTranslation()
  return (
    <>
      <span role="status" className="sr-only">
        {t('common.loading')}
      </span>
      <header
        aria-hidden="true"
        className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2"
      >
        <StudentSectionHeader itemId="student-utilities" title={t('studentUtilities.title')} />
        <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:flex-nowrap">
          <Skeleton className="h-10 min-w-0 flex-1 rounded-lg sm:w-52 sm:flex-none" />
          <Skeleton className="order-last h-10 w-full rounded-xl sm:order-none sm:w-56" />
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
      </header>

      <div
        aria-hidden="true"
        className={`${card} flex h-9 shrink-0 items-center gap-3 rounded-lg px-3`}
      >
        <Skeleton className="h-4 w-4 shrink-0" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>

      <div className="relative shrink-0">
        {/* Lớp thật giữ kích thước; các khối xám phủ lên không tham gia tính chiều cao. */}
        <div aria-hidden="true" className="invisible lg:[&>div]:grid-cols-4">
          <UtilityMonthlyOverview
            loading
            metric={metric}
            summary={null}
            records={[]}
            locale={locale}
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`${card} flex min-w-0 items-center gap-3 p-3`}>
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-6 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="grid items-start gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-stretch xl:grid-cols-[minmax(0,1fr)_400px]"
      >
        {/* Thẻ hóa đơn phòng */}
        <div
          className={`${card} flex min-h-[420px] flex-col overflow-hidden lg:order-1 lg:min-h-0`}
        >
          <div className="border-app-border flex min-h-12 shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
            <Skeleton className="h-4 w-44" />
            <div className="flex items-center gap-1">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>
          <div className="border-app-border bg-surface-muted/50 min-h-[42px] border-b px-3 py-2.5">
            <Skeleton className="mt-0.5 h-4 w-44" />
          </div>
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="border-app-border space-y-3 rounded-xl border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3.5 w-32" />
                  </div>
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <div className="border-app-border flex items-end justify-between gap-3 border-t pt-3">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-3.5 w-40" />
                </div>
                <div className="flex justify-end gap-2">
                  <Skeleton className="h-8 w-20 rounded-lg" />
                  <Skeleton className="h-8 w-28 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cột phải: lịch + quy định */}
        <div className="mx-auto flex w-full max-w-[400px] min-w-0 flex-col gap-3 lg:order-2 lg:mx-0 lg:min-h-0 lg:max-w-none">
          {/* Dùng chính lịch thật: đúng số tuần 4/5/6 và đúng chiều cao của tháng đang xem. */}
          <UtilityCalendar
            loading
            metric={metric}
            month={month}
            records={[]}
            selectedDate=""
            locale={locale}
            onSelectDate={() => {}}
          />
          <RoomUtilityPolicyPanel
            variant="card"
            policy={null}
            className="shrink-0 lg:min-h-[148px] lg:flex-1"
          />
        </div>
      </div>
    </>
  )
}
