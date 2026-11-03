import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { StudentRoomUtilityPanel } from '../../room-utilities/StudentRoomUtilityPanel'
import { UtilityDailyDialog } from '../components/UtilityDailyDialog'
import { RoomUtilityPolicyPanel } from '../../room-utilities/components/RoomUtilityPolicyPanel'
/*eslint-disable */
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Info,
  RefreshCw,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type {
  RoomUtilityPolicy,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'
import type { StudentMonthlyUsage } from '../api/student-utilities.api'
import { studentUtilitiesApi } from '../api/student-utilities.api'
import { formatDateTime } from '../../../common/utils/date'
import { aggregateUsage, firstVisibleMonth, stayStartDate } from '../utils/usage'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import { UtilityCalendar, UtilityMonthlyOverview } from '../components'
import { StudentUtilitiesSkeleton } from '../components/StudentUtilitiesSkeleton'

const todayInVietnam = new Date(
  new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }),
)
const recentMonths = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(todayInVietnam.getFullYear(), todayInVietnam.getMonth() - index, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
})

export function StudentUtilitiesPage() {
  const { t, i18n } = useTranslation()
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = page.current
    const viewport = element?.parentElement
    if (!element || !viewport) return
    // Dùng chiều cao thực còn lại sau header và padding, tránh cuộn cả trang.
    const resize = () => {
      const style = getComputedStyle(viewport)
      const height =
        viewport.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      element.style.setProperty('--utilities-height', `${Math.max(0, height)}px`)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(viewport)
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])
  const [showDaily, setShowDaily] = useState(false)
  const closeDaily = useCallback(() => setShowDaily(false), [])
  const { notify } = useAppStore()
  const [metric, setMetric] = useState<UtilityMetric>('electricity')
  const [selectedMonth, setSelectedMonth] = useState(recentMonths[0])
  const [selectedDate, setSelectedDate] = useState('')
  const [usage, setUsage] = useState<StudentMonthlyUsage | null>(null)
  const [loading, setLoading] = useState(true)
  // Quy định đóng tiền do khung hóa đơn tải về, hiển thị ở thẻ dưới lịch.
  const [policy, setPolicy] = useState<RoomUtilityPolicy | null>(null)
  // Bấm nút làm mới ở header: tải lại số liệu tháng và khung hóa đơn phòng.
  const [refreshToken, setRefreshToken] = useState(0)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const { records, summary, seriesByDate } = useMemo(
    () =>
      usage
        ? aggregateUsage(usage, selectedMonth)
        : {
            records: [] as UtilityConsumptionRecord[],
            summary: null,
            seriesByDate: new Map(),
          },
    [usage, selectedMonth],
  )
  // Mốc vào ở của phòng hiện tại (mọi phản hồi đều kèm): không cho chọn tháng trước tháng vào ở.
  const [stay, setStay] = useState<{ visibleFrom: string | null; notCheckedIn: boolean } | null>(
    null,
  )
  const availableMonths = useMemo(() => {
    if (stay?.notCheckedIn) return recentMonths.slice(0, 1)
    const first = firstVisibleMonth(stay?.visibleFrom)
    return first ? recentMonths.filter((month) => month >= first) : recentMonths
  }, [stay])
  const firstStayDate = stayStartDate(stay?.visibleFrom)
  const selectedRecord = records.find((record) => record.date === selectedDate)
  const selectedMonthIndex = availableMonths.indexOf(selectedMonth)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setUsage(null)
    studentUtilitiesApi
      .getMonth(selectedMonth)
      .then((result) => {
        if (cancelled) return
        setUsage(result)
        // Server cũ không trả residencyStatus: giữ bộ chọn 12 tháng như trước.
        if (result.residencyStatus)
          setStay({
            visibleFrom: result.visibleFrom ?? null,
            notCheckedIn: result.residencyStatus === 'NOT_CHECKED_IN',
          })
        const days = aggregateUsage(result, selectedMonth).records
        setSelectedDate(days.at(-1)?.date ?? '')
      })
      .catch((cause: unknown) => {
        if (!cancelled)
          notify(
            cause instanceof Error ? cause.message : 'Không thể tải dữ liệu điện nước',
            'error',
          )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify, selectedMonth, refreshToken])

  // Phòng của sinh viên vừa có số đo giờ mới (WebSocket): tải lại ngầm nếu đang xem tháng hiện tại.
  useIotTelemetryRefresh(() => {
    if (selectedMonth !== recentMonths[0]) return
    studentUtilitiesApi
      .getMonth(selectedMonth)
      .then(setUsage)
      .catch(() => undefined)
  })

  const formatMonth = (value: string) => {
    const [year, month] = value.split('-').map(Number)
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
      new Date(year, month - 1, 1),
    )
  }

  // Tháng đang chọn nằm trước tháng vào ở (vừa biết mốc): chuyển về tháng sớm nhất được xem.
  useEffect(() => {
    if (!availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths.at(-1) ?? recentMonths[0])
      setSelectedDate('')
      setShowDaily(false)
    }
  }, [availableMonths, selectedMonth])

  const selectMonth = (month: string) => {
    setSelectedMonth(month)
    setSelectedDate('')
    setShowDaily(false)
  }

  // Chuyển tháng (‹ tháng ›) đặt cùng hàng tiêu đề "Hóa đơn điện nước phòng", bên phải.
  const monthNav = (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={selectedMonthIndex >= availableMonths.length - 1}
        onClick={() => selectMonth(availableMonths[selectedMonthIndex + 1])}
        aria-label={t('studentUtilities.calendar.previousMonth')}
        className="border-app-border text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
      >
        <ChevronLeft size={17} />
      </button>
      <span className="text-app min-w-32 text-center font-medium">
        {formatMonth(selectedMonth)}
      </span>
      <button
        type="button"
        disabled={selectedMonthIndex <= 0}
        onClick={() => selectMonth(availableMonths[selectedMonthIndex - 1])}
        aria-label={t('studentUtilities.calendar.nextMonth')}
        className="border-app-border text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
      >
        <ChevronRight size={17} />
      </button>
    </div>
  )

  return (
    <div
      ref={page}
      aria-busy={loading}
      className="flex min-h-full flex-col gap-2 text-[13px] lg:h-[var(--utilities-height,100%)] lg:min-h-0 lg:overflow-hidden"
    >
      {/* Đang tải số liệu tháng: cả trang hiện khung chờ (wireframe), không giữ lại phần nào. */}
      {loading && !usage ? (
        <StudentUtilitiesSkeleton month={selectedMonth} metric={metric} locale={locale} />
      ) : (
        <>
          <header className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2">
            <StudentSectionHeader itemId="student-utilities" title={t('studentUtilities.title')} />
            <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:flex-nowrap">
              <label className="border-app-border bg-surface focus-group relative flex min-w-0 flex-1 items-center sm:min-w-52 sm:flex-none gap-2 rounded-lg border px-3 py-2">
                <CalendarDays className="text-primary" size={18} />
                <span className="sr-only">{t('studentUtilities.selectMonth')}</span>
                <select
                  value={selectedMonth}
                  onChange={(event) => selectMonth(event.target.value)}
                  className="text-app min-w-0 flex-1 appearance-none border-0 bg-transparent pr-6 font-medium outline-none"
                >
                  {availableMonths.map((month) => (
                    <option key={month} value={month}>
                      {formatMonth(month)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="text-app-muted pointer-events-none absolute right-3"
                  size={15}
                />
              </label>
              <div
                className="bg-surface-muted order-last flex w-full shrink-0 rounded-xl p-1 sm:order-none sm:w-fit"
                role="group"
                aria-label={t('studentUtilities.resourceType')}
              >
                {(['electricity', 'water'] as const).map((item) => {
                  const Icon = item === 'electricity' ? Zap : Droplets
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setMetric(item)}
                      aria-pressed={metric === item}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-8 py-1.5 font-semibold transition-colors sm:flex-none ${metric === item ? 'bg-primary text-on-primary' : 'text-app-muted interactive-muted'}`}
                    >
                      <Icon size={17} />
                      {t(`studentUtilities.${item}`)}
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setRefreshToken((value) => value + 1)}
                aria-label={t('roomUtility.refresh')}
                title={t('roomUtility.refresh')}
                className="border-app-border bg-surface text-primary interactive-muted focus-token grid h-10 w-10 shrink-0 place-items-center rounded-lg border disabled:opacity-50"
              >
                <RefreshCw
                  size={18}
                  className={loading ? 'animate-spin motion-reduce:animate-none' : ''}
                />
              </button>
            </div>
          </header>

          {/* Đang tải: giữ chỗ dòng thông báo giá bằng skeleton cùng kích thước để trang không nhảy. */}
          {!usage && loading && (
            <p
              aria-hidden="true"
              className="motion-skeleton flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-transparent select-none"
            >
              <Info size={15} className="shrink-0" />…
            </p>
          )}
          {usage && (
            <p
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 ${usage[`${metric}EstimatedCost`] == null ? 'soft-warning' : 'bg-surface-muted text-app-muted'}`}
            >
              <Info size={15} className="shrink-0" aria-hidden="true" />
              {usage.residencyStatus === 'NOT_CHECKED_IN'
                ? t('studentUtilities.notCheckedIn')
                : usage[`${metric}PriceStatus`] === 'HISTORICAL_ROOM_UNVERIFIED'
                  ? t('studentUtilities.historicalRoomUnverified')
                  : usage[`${metric}EstimatedCost`] == null
                    ? // Ghi rõ lý do: tháng này chưa có giá của loại này, hay phòng chưa đủ số đo.
                      t(
                        usage[`${metric}PriceStatus`] === 'MISSING'
                          ? 'studentUtilities.priceMissing'
                          : 'studentUtilities.readingsMissing',
                        { resource: t(`studentUtilities.resources.${metric}`) },
                      )
                    : t('studentUtilities.roomEstimateNote')}
              {usage.residencyStatus !== 'NOT_CHECKED_IN' &&
                usage.visibleFrom &&
                ` ${t('studentUtilities.usageSince', { time: formatDateTime(usage.visibleFrom) })}`}
            </p>
          )}

          <div className="shrink-0 lg:[&>div]:grid-cols-4">
            <UtilityMonthlyOverview
              loading={loading}
              metric={metric}
              summary={summary}
              records={records}
              locale={locale}
            />
          </div>

          <div className="grid items-start gap-3 lg:min-h-0 lg:flex-1 lg:items-stretch lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px]">
            {/* Cột phải (màn rộng): lịch (ô vuông, cao theo nội dung) + thẻ Quy định nhỏ lấp phần còn lại. */}
            <div className="mx-auto flex w-full max-w-[400px] min-w-0 flex-col gap-3 lg:order-2 lg:mx-0 lg:min-h-0 lg:max-w-none">
              <UtilityCalendar
                loading={loading}
                metric={metric}
                month={selectedMonth}
                records={records}
                firstStayDate={firstStayDate}
                selectedDate={selectedDate}
                locale={locale}
                onSelectDate={(date) => {
                  setSelectedDate(date)
                  setShowDaily(true)
                }}
              />
              <RoomUtilityPolicyPanel
                variant="card"
                policy={policy}
                className="shrink-0 lg:min-h-[148px] lg:flex-1"
              />
            </div>
            <div id="room-utility-bills" className="min-w-0 scroll-mt-4 lg:order-1 lg:min-h-0">
              <StudentRoomUtilityPanel
                embedded
                onPolicyChange={setPolicy}
                headerExtra={monthNav}
                refreshToken={refreshToken}
              />
            </div>
          </div>
        </>
      )}

      {showDaily && selectedRecord && (
        <UtilityDailyDialog
          metric={metric}
          record={selectedRecord}
          series={seriesByDate.get(selectedDate) ?? []}
          locale={locale}
          onClose={closeDaily}
        />
      )}
    </div>
  )
}
