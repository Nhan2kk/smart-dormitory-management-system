import { BedDouble, Crown, RefreshCw, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components/Motion'
import '../../student-dashboard/pages/student-dashboard.css'
import { StudentAvatar } from '../../../common/layouts/student-portal/StudentAvatar'
import { residencyRecordApi, type Roommate } from '../api/residency-record.api'

interface RoommatesCardProps {
  /** Mã phòng đang ở, dùng làm khóa tải lại khi sinh viên đổi phòng. */
  roomKey: string
}

/** Danh sách sinh viên đang ở cùng phòng với sinh viên hiện tại. */
export function RoommatesCard({ roomKey }: RoommatesCardProps) {
  const { t } = useTranslation()
  const [roommates, setRoommates] = useState<Roommate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isCancelled = false

    async function fetchRoommates() {
      setIsLoading(true)
      setHasError(false)
      try {
        const result = await residencyRecordApi.getRoommates()
        if (!isCancelled) setRoommates(result)
      } catch {
        if (!isCancelled) setHasError(true)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    void fetchRoommates()
    return () => {
      isCancelled = true
    }
  }, [roomKey, reloadKey])

  return (
    <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3 sm:p-4">
      <div className="border-app-border flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 sm:pb-3">
        <div className="flex items-center gap-2">
          <Users className="text-primary" size={18} />
          <h2 className="text-app text-sm font-semibold">{t('records.student.roommates.title')}</h2>
        </div>
        {!isLoading && !hasError && (
          <span className="soft-primary status-badge">
            {t('records.student.roommates.count', { count: roommates.length })}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="border-app-border bg-surface-muted flex items-center gap-3 rounded-lg border p-3"
            >
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : hasError ? (
        <div className="text-app-muted flex flex-col items-center gap-2 py-6 text-center">
          <span>{t('records.student.roommates.loadFailed')}</span>
          <button
            type="button"
            onClick={() => setReloadKey((prev) => prev + 1)}
            className="border-app-border bg-surface text-app interactive-muted flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium"
          >
            <RefreshCw size={14} />
            {t('records.student.roommates.retry')}
          </button>
        </div>
      ) : roommates.length === 0 ? (
        <p className="text-app-muted py-6 text-center">{t('records.student.roommates.empty')}</p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {roommates.map((roommate) => (
            <li
              key={roommate.studentId}
              className="student-home-action min-w-0"
              title={[roommate.fullName, roommate.studentCode, roommate.className, roommate.faculty]
                .filter(Boolean)
                .join(' · ')}
            >
              <StudentAvatar
                name={roommate.fullName ?? ''}
                url={roommate.avatarUrl}
                size="h-[46px] w-[46px]"
              />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="student-home-action-title truncate">
                    {roommate.fullName ?? '—'}
                  </span>
                  {roommate.me && (
                    <span className="soft-success status-badge shrink-0">
                      {t('records.student.roommates.you')}
                    </span>
                  )}
                  {roommate.representative && (
                    <span
                      className="soft-warning status-badge flex shrink-0 items-center gap-1"
                      title={t('records.student.roommates.representative')}
                    >
                      <Crown size={11} />
                      {t('records.student.roommates.representative')}
                    </span>
                  )}
                </span>
                <span className="text-app-muted block truncate text-[13px]">
                  {[roommate.studentCode, roommate.className].filter(Boolean).join(' · ') || '—'}
                </span>
                {roommate.faculty && (
                  <span className="text-app-muted block truncate text-[13px]">
                    {roommate.faculty}
                  </span>
                )}
              </span>
              <span
                className="soft-primary flex h-[30px] shrink-0 items-center rounded-full px-2.5 text-xs font-semibold"
                title={t('records.student.bed')}
              >
                <span className="flex items-center gap-1">
                  <BedDouble size={13} />
                  {roommate.bedCode ?? '—'}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
