import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components'

const CARD = 'dashboard-card bg-surface flex min-h-0 min-w-0 flex-col rounded-2xl p-4'

/** Đầu thẻ: tiêu đề + liên kết bên phải, cùng chiều cao với `DashboardCard`. */
function CardHeader() {
  return (
    <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-3.5 w-16" />
    </div>
  )
}

/** Các dòng nhãn + giá trị (danh sách việc, sự cố, tòa nhà). */
function Rows({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className={`h-3.5 ${i % 2 ? 'w-1/2' : 'w-3/4'}`} />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  )
}

/**
 * Khung chờ lưới thẻ của dashboard admin trong lần tải đầu: biểu đồ xu hướng, công suất tòa nhà,
 * việc cần xử lý, tình trạng thanh toán và sự cố đang mở. Cùng lưới/khoảng cách với màn thật.
 */
export function DashboardGridSkeleton() {
  const { t } = useTranslation()
  return (
    <div
      aria-busy="true"
      className="mt-1 grid min-h-0 flex-1 !gap-3 md:grid-cols-2 xl:grid-cols-12 xl:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)]"
    >
      <span role="status" className="sr-only">
        {t('common.loading')}
      </span>
      <div aria-hidden="true" className={`${CARD} min-h-[280px] md:col-span-2 xl:col-span-8`}>
        <CardHeader />
        <div className="flex min-h-0 flex-1 items-end gap-2 pt-2">
          {[45, 70, 55, 85, 60, 75, 50, 90, 65, 80, 58, 72].map((height, i) => (
            <Skeleton key={i} className="flex-1 rounded-t-md" style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className={`${CARD} xl:col-span-4`}>
        <CardHeader />
        <Rows count={4} />
      </div>
      <div aria-hidden="true" className={`${CARD} xl:col-span-4`}>
        <CardHeader />
        <Rows count={4} />
      </div>
      <div aria-hidden="true" className={`${CARD} xl:col-span-4`}>
        <CardHeader />
        <div className="flex flex-1 items-center gap-4">
          <Skeleton className="aspect-square w-28 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-3.5 w-full" />
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className={`${CARD} xl:col-span-4`}>
        <CardHeader />
        <Rows count={3} />
      </div>
    </div>
  )
}
