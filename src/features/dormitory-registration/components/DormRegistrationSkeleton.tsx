import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components/Motion'

/** Dùng chung lưới của màn thật để khung chờ không đổi bề rộng cột hoặc chiều cao màn hình. */
export function RegistrationContentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto xl:grid-cols-[minmax(420px,1.08fr)_minmax(360px,0.92fr)_340px] xl:overflow-hidden">
      {children}
    </div>
  )
}

/** Khung tải trang đăng ký: đủ banner, bước, bộ chọn, bảng phòng, sơ đồ giường và nút thanh toán. */
export function DormRegistrationSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden" aria-busy="true">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
        <StudentSectionHeader itemId="register-dorm" title={t('dormRegistration.title')} />
      </header>
      <span role="status" className="sr-only">
        {t('common.loading')}
      </span>
      <div
        aria-hidden="true"
        className="border-app-border bg-surface flex h-[42px] shrink-0 items-center gap-3 rounded-xl border px-4"
      >
        <Skeleton className="h-4 w-4 shrink-0" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="ml-auto h-4 w-16" />
      </div>
      <div
        aria-hidden="true"
        className="border-app-border bg-surface shrink-0 rounded-xl border px-3 py-3 shadow-sm sm:px-5 sm:py-4"
      >
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="mx-auto h-4 w-4/5" />
          ))}
        </div>
        <div className="relative mt-3 flex items-center">
          <div className="bg-app-border absolute right-[10%] left-[10%] h-0.5" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="relative z-10 flex flex-1 justify-center">
              <Skeleton className="ring-surface h-7 w-7 rounded-full ring-2 sm:h-9 sm:w-9" />
            </div>
          ))}
        </div>
        <div className="mt-2 hidden grid-cols-5 gap-2 sm:grid">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="mx-auto h-4 w-3/4" />
          ))}
        </div>
      </div>
      <RegistrationContentLayout>
        <div
          aria-hidden="true"
          className="flex min-w-0 flex-col gap-2.5 xl:min-h-0 xl:overflow-hidden"
        >
          <div className="border-app-border bg-surface shrink-0 rounded-lg border p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-[46px] w-full rounded-lg" />
                </div>
              ))}
            </div>
          </div>
          <div className="border-app-border bg-surface flex min-h-72 flex-col rounded-lg border p-4 shadow-sm xl:min-h-0 xl:flex-1">
            <Skeleton className="mb-3 h-5 w-40 shrink-0" />
            <div className="border-app-border flex-1 overflow-hidden rounded-md border">
              <div className="bg-surface-muted grid h-10 grid-cols-5 items-center gap-3 px-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
              {Array.from({ length: 6 }, (_, row) => (
                <div
                  key={row}
                  className="border-app-border grid h-11 grid-cols-5 items-center gap-3 border-t px-3"
                >
                  {Array.from({ length: 5 }, (_, col) => (
                    <Skeleton
                      key={col}
                      className={col === 0 ? 'mx-auto h-4 w-4 rounded-full' : 'h-4 w-full'}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3 flex shrink-0 gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-4 w-20" />
              ))}
            </div>
            <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-32 rounded-md" />
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="border-app-border bg-surface flex min-h-80 min-w-0 flex-col rounded-lg border p-4 shadow-sm xl:min-h-0 xl:overflow-hidden"
        >
          <div className="flex shrink-0 items-center justify-between gap-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-6 w-16 rounded-md" />
          </div>
          <div className="border-app-border bg-surface-muted mt-4 flex-1 overflow-hidden rounded-xl border-2 p-4">
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="border-app-border bg-surface overflow-hidden rounded-lg border"
                >
                  <div className="border-app-border border-b p-2">
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                  {[0, 1].map((level) => (
                    <div
                      key={level}
                      className="border-app-border flex h-14 items-center gap-2 border-b px-3"
                    >
                      <Skeleton className="h-5 w-5 shrink-0" />
                      <Skeleton className="h-4 flex-1" />
                      <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex shrink-0 flex-wrap gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-4 w-20" />
            ))}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="flex min-w-0 flex-col gap-3 pb-1 xl:min-h-0 xl:overflow-y-auto"
        >
          <div className="border-app-border bg-surface shrink-0 overflow-hidden rounded-lg border shadow-sm">
            <div className="bg-surface-muted space-y-2 p-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-5 w-full" />
            </div>
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="border-app-border flex h-[46px] items-center justify-between gap-3 border-b px-4"
              >
                <Skeleton className="h-4 w-4 shrink-0" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="ml-auto h-4 w-16" />
              </div>
            ))}
            <div className="space-y-4 p-4">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-8 w-28 rounded-md" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-28" />
              </div>
            </div>
          </div>
          <Skeleton className="h-11 w-full shrink-0 rounded-lg" />
          <Skeleton className="h-11 w-full shrink-0 rounded-lg" />
          <div className="border-app-border bg-surface shrink-0 space-y-2 rounded-lg border p-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      </RegistrationContentLayout>
    </div>
  )
}
