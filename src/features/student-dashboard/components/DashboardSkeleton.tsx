import { Skeleton } from '../../../common/components/Motion'

/** Khung chờ theo đúng bố cục nội dung, không thêm một card/padding lồng bên trong card thật. */
export function DashboardSkeleton({
  variant,
}: {
  variant: 'profile' | 'residence' | 'count' | 'notifications' | 'usage' | 'payments' | 'total'
}) {
  if (variant === 'profile')
    return (
      <div aria-hidden="true">
        <div className="mt-3 flex h-12 items-center gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="divide-app-border mt-3 divide-y">
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      </div>
    )
  if (variant === 'residence')
    return (
      <div aria-hidden="true" className="mt-3 grid flex-1 grid-cols-[96px_1fr] gap-4">
        <div className="bg-surface-muted flex flex-col items-center justify-center gap-3 rounded-xl p-3">
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-6 w-6 rounded" />
        </div>
        <div className="divide-app-border divide-y">
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      </div>
    )
  if (variant === 'count' || variant === 'notifications')
    return (
      <div aria-hidden="true" className="mt-2">
        <div className="flex h-10 items-end gap-2">
          <Skeleton className="h-10 w-12" />
          {variant === 'notifications' && <Skeleton className="mb-1 h-4 w-20" />}
        </div>
        <Skeleton className={`${variant === 'notifications' ? 'mt-2' : 'mt-1'} h-5 w-36`} />
      </div>
    )
  if (variant === 'usage')
    return (
      <div aria-hidden="true" className="mt-3 space-y-3">
        <SkeletonRow />
        <SkeletonRow />
      </div>
    )
  if (variant === 'total')
    return (
      <div
        aria-hidden="true"
        className="border-app-border mt-3 flex items-center justify-between gap-3 border-t pt-3"
      >
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-24" />
      </div>
    )
  return (
    <div aria-hidden="true" className="mt-3 space-y-3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex min-h-8 items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

function SkeletonRow() {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 py-2">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-2/5" />
    </div>
  )
}

/** Cùng vùng vẽ h-60 với biểu đồ thật: hai trục, lưới, 7 nhóm cột và nhãn ngày. */
export function DashboardChartSkeleton() {
  const heights = ['h-12', 'h-24', 'h-20', 'h-36', 'h-28', 'h-32', 'h-16']
  return (
    <div aria-hidden="true" className="relative h-60 min-w-0 px-[42px] pb-7 pt-1">
      <div className="absolute inset-y-1 left-0 flex w-8 flex-col justify-between pb-7">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-3 w-6" />
        ))}
      </div>
      <div className="absolute inset-y-1 right-0 flex w-8 flex-col justify-between pb-7">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-3 w-6" />
        ))}
      </div>
      <div className="relative h-full">
        <div className="absolute inset-0 flex flex-col justify-between">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="border-app-border border-t border-dashed" />
          ))}
        </div>
        <div className="absolute inset-0 grid grid-cols-7 items-end gap-2 px-2">
          {heights.map((height, i) => (
            <div key={height} className="flex items-end justify-center gap-1">
              <Skeleton className={`${height} w-3 max-w-[40%] rounded-t`} />
              <Skeleton
                className={`${heights[(i + 3) % heights.length]} w-3 max-w-[40%] rounded-t`}
              />
            </div>
          ))}
        </div>
        <div className="absolute -bottom-6 inset-x-0 grid grid-cols-7 gap-2">
          {heights.map((height) => (
            <Skeleton key={height} className="mx-auto h-3 w-7 max-w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
