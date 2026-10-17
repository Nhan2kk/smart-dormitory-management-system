import { SkeletonCard } from '../../../common/components/Motion'
import { StudentRoomUtilityPanel } from '../../room-utilities/StudentRoomUtilityPanel'
/*eslint-disable */
import { CalendarDays, ChevronDown, Droplets, Zap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { UtilityConsumptionRecord, UtilityMetric } from '../../../common/types'
import type { StudentMonthlyUsage } from '../api/student-utilities.api'
import { studentUtilitiesApi } from '../api/student-utilities.api'
import { aggregateUsage } from '../utils/usage'
import { useIotTelemetryRefresh } from '../../../common/hooks/useIotTelemetryRefresh'
import {
  ConsumptionHistoryCard,
  UtilityCalendar,
  UtilityDailyDetail,
  UtilityMonthlyOverview,
} from '../components'

const todayInVietnam = new Date(
  new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }),
)
const availableMonths = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(todayInVietnam.getFullYear(), todayInVietnam.getMonth() - index, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
})

export function StudentUtilitiesPage() {
  const { t, i18n } = useTranslation()
  const [roomBilling, setRoomBilling] = useState(false)
  const { notify } = useAppStore()
  const [metric, setMetric] = useState<UtilityMetric>('electricity')
  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0])
  const [selectedDate, setSelectedDate] = useState('')
  const [usage, setUsage] = useState<StudentMonthlyUsage | null>(null)
  const [loading, setLoading] = useState(true)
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
  }, [notify, selectedMonth])

  // Phòng của sinh viên vừa có số đo giờ mới (WebSocket): tải lại ngầm nếu đang xem tháng hiện tại.
  useIotTelemetryRefresh(() => {
    if (selectedMonth !== availableMonths[0]) return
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

  const selectMonth = (month: string) => {
    setSelectedMonth(month)
    setSelectedDate('')
  }

  if (roomBilling) return <StudentRoomUtilityPanel onBack={() => setRoomBilling(false)} />

  return (
    <div
      aria-busy={loading}
      className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden"
    >
      <header className="flex h-14 shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app flex items-center gap-2 text-[22px] font-semibold">
          {t('studentUtilities.title')}
        </h1>
        <button
          onClick={() => setRoomBilling(true)}
          className="border-app-border text-primary rounded-lg border px-3 py-2"
        >
          {t('roomUtility.title')}
        </button>
        <div className="flex gap-3">
          <label className="border-app-border bg-surface focus-group relative flex min-w-52 items-center gap-2 rounded-lg border px-3 py-2">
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
            className="bg-surface-muted flex w-full shrink-0 rounded-xl p-1 sm:w-fit"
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
        </div>
      </header>

      {usage && (
        <p className="border-app-border bg-surface-muted text-app-muted rounded-lg border p-2">
          {usage[`${metric}PriceStatus`] === 'HISTORICAL_ROOM_UNVERIFIED'
            ? t('studentUtilities.historicalRoomUnverified')
            : usage[`${metric}EstimatedCost`] == null
              ? t('studentUtilities.priceUnavailable')
              : t('studentUtilities.roomEstimateNote')}
        </p>
      )}

      <UtilityMonthlyOverview
        loading={loading}
        metric={metric}
        summary={summary}
        records={records}
        locale={locale}
      />

      {loading ? (
        <div className="grid gap-3 xl:grid-cols-2">
          <SkeletonCard label={t('common.loading')} lines={8} />
          <SkeletonCard label={t('common.loading')} lines={8} />
        </div>
      ) : (
        <div className="motion-stagger grid shrink-0 gap-3 xl:min-h-0 xl:flex-[1.35] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <UtilityCalendar
            metric={metric}
            month={selectedMonth}
            records={records}
            selectedDate={selectedDate}
            locale={locale}
            onSelectDate={setSelectedDate}
            onPreviousMonth={() => selectMonth(availableMonths[selectedMonthIndex + 1])}
            onNextMonth={() => selectMonth(availableMonths[selectedMonthIndex - 1])}
            canGoPrevious={selectedMonthIndex < availableMonths.length - 1}
            canGoNext={selectedMonthIndex > 0}
          />
          <UtilityDailyDetail
            metric={metric}
            record={selectedRecord}
            series={seriesByDate.get(selectedDate) ?? []}
            locale={locale}
          />
        </div>
      )}

      {loading ? (
        <SkeletonCard label={t('common.loading')} lines={4} />
      ) : (
        <div className="motion-rise shrink-0 xl:min-h-0 xl:flex-[0.85] xl:overflow-hidden">
          <ConsumptionHistoryCard
            metric={metric}
            records={records}
            locale={locale}
            onSelectRecord={(record) => setSelectedDate(record.date)}
          />
        </div>
      )}
    </div>
  )
}
