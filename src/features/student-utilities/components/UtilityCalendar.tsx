import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components/Motion'
import type { UtilityConsumptionRecord, UtilityMetric } from '../../../common/types'

type UtilityCalendarProps = {
  metric: UtilityMetric
  month: string
  records: UtilityConsumptionRecord[]
  /** Ngày bắt đầu ở (YYYY-MM-DD); ngày trước đó hiện "Chưa ở" thay vì như thiếu dữ liệu. */
  firstStayDate?: string | null
  selectedDate: string
  locale: string
  onSelectDate: (date: string) => void
  /** Đang tải: giữ nguyên khung lịch, ô ngày hiện skeleton (không đổi kích thước khi có dữ liệu). */
  loading?: boolean
}

export function UtilityCalendar({
  metric,
  month,
  records,
  firstStayDate = null,
  selectedDate,
  locale,
  onSelectDate,
  loading = false,
}: UtilityCalendarProps) {
  const { t } = useTranslation()
  const [year, monthIndex] = month.split('-').map(Number)
  const firstDay = new Date(year, monthIndex - 1, 1).getDay()
  const daysInMonth = new Date(year, monthIndex, 0).getDate()
  const calendarCells = Math.ceil((firstDay + daysInMonth) / 7) * 7
  const trailingDays = calendarCells - firstDay - daysInMonth
  const recordByDay = new Map(records.map((record) => [Number(record.date.slice(-2)), record]))
  // Tiếng Việt viết gọn CN, T2…T7; ngôn ngữ khác dùng tên thứ viết tắt (02/08/2026 là Chủ nhật).
  const weekDays = Array.from({ length: 7 }, (_, index) =>
    locale.startsWith('vi')
      ? index === 0
        ? 'CN'
        : `T${index + 1}`
      : new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
          new Date(Date.UTC(2026, 7, 2 + index)),
        ),
  )
  const unit = metric === 'electricity' ? 'kWh' : 'm³'
  const valueOf = (record: UtilityConsumptionRecord) =>
    metric === 'electricity' ? record.electricityConsumptionKwh : record.waterConsumptionM3
  const toneOf = (value: number) => {
    if (metric === 'electricity') {
      if (value <= 5) return 'soft-success'
      if (value > 8) return 'soft-danger'
      return 'soft-warning'
    }
    if (value < 0.22) return 'soft-success'
    if (value >= 0.36) return 'soft-danger'
    return 'soft-warning'
  }
  // Tiếng Việt viết "Tháng 11, 2026"; ngôn ngữ khác dùng tên tháng đầy đủ.
  const monthLabel = locale.startsWith('vi')
    ? `Tháng ${monthIndex}, ${year}`
    : new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
        new Date(year, monthIndex - 1, 1),
      )

  return (
    <section
      aria-busy={loading}
      aria-label={loading ? t('common.loading') : undefined}
      className="border-app-border bg-surface flex shrink-0 flex-col overflow-hidden rounded-2xl border"
    >
      <div className="mx-4 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-app-border py-3">
        <h2 className="text-app text-sm font-semibold">
          <span className="relative">
            <span className={loading ? 'invisible' : ''}>
              {t('studentUtilities.calendar.title', {
                resource: t(`studentUtilities.${metric}`).toLocaleLowerCase(locale),
              })}
            </span>
            {loading && <Skeleton className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2" />}
          </span>
        </h2>
        {/* Chuyển tháng nằm ở header trang; ở đây chỉ hiện tháng đang xem. */}
        <span className="text-app-muted relative font-medium">
          <span className={loading ? 'invisible' : ''}>{monthLabel}</span>
          {loading && <Skeleton className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2" />}
        </span>
      </div>

      <div className="grid shrink-0 grid-cols-7 gap-1 px-3 pt-3 pb-1">
        {weekDays.map((day, index) => (
          <div key={`${day}-${index}`} className="text-app-muted py-1 text-center font-medium">
            <span className="relative inline-block">
              <span className={loading ? 'invisible' : ''}>{day}</span>
              {loading && <Skeleton className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2" />}
            </span>
          </div>
        ))}
      </div>

      {/* Ô ngày luôn vuông (aspect-square), không kẻ lưới; ngày có số đo tô nền nhạt theo mức tiêu thụ. */}
      <div className="grid grid-cols-7 gap-1 px-3 pb-2">
        {Array.from({ length: firstDay }, (_, index) => (
          <span key={`empty-${index}`} aria-hidden />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1
          const record = recordByDay.get(day)
          const value = record ? valueOf(record) : 0
          const date = `${month}-${String(day).padStart(2, '0')}`
          const selected = date === selectedDate
          const beforeStay = firstStayDate != null && date < firstStayDate
          const filled = !loading && record
          return (
            <button
              key={date}
              type="button"
              onClick={() => record && onSelectDate(date)}
              disabled={loading || !record}
              aria-pressed={selected}
              title={!loading && beforeStay ? t('studentUtilities.beforeStay') : undefined}
              className={`focus-visible:ring-primary relative flex aspect-square min-w-0 flex-col items-center justify-center rounded-xl px-1 py-0.5 text-center outline-none transition focus-visible:z-10 focus-visible:ring-2 ${filled ? `${toneOf(value)} ring-1 ring-current/30 ring-inset hover:brightness-95` : beforeStay && !loading ? 'text-app-muted' : 'text-app'} ${filled && selected ? 'ring-2 ring-current/80' : ''}`}
            >
              <strong
                className={`relative text-[14px] leading-tight ${filled ? 'font-semibold' : 'font-medium'}`}
              >
                <span className={loading ? 'invisible' : ''}>{day}</span>
                {loading && <Skeleton className="absolute inset-0 min-w-3" />}
              </strong>
              {loading ? (
                <Skeleton className="mt-1 h-2 w-3/5" />
              ) : record ? (
                // Số và đơn vị xuống hai dòng để chữ không sát viền ô hẹp.
                <span className="mt-0.5 flex max-w-full flex-col items-center leading-none">
                  <span className="max-w-full truncate text-[10px] font-semibold">
                    {value.toLocaleString(locale, { maximumFractionDigits: 2 })}
                  </span>
                  <span className="mt-px text-[9px] font-medium opacity-80">{unit}</span>
                </span>
              ) : (
                beforeStay && (
                  <span className="mt-0.5 max-w-full truncate text-[10px] leading-tight">
                    {t('studentUtilities.beforeStay')}
                  </span>
                )
              )}
            </button>
          )
        })}
        {Array.from({ length: trailingDays }, (_, index) => (
          <span key={`trailing-${index}`} aria-hidden />
        ))}
      </div>

      <div className="text-app-muted relative flex min-h-11 shrink-0 flex-wrap items-center gap-x-5 gap-y-1 px-4 pt-1 pb-3">
        {/* Giữ hình học cả chú giải khi tải hoặc không có dữ liệu, tránh đổi chiều cao footer. */}
        {(['low', 'normal', 'high'] as const).map((tone) => (
          <span
            key={tone}
            className={`relative flex items-center gap-2 ${!loading && !records.length ? 'invisible' : ''}`}
          >
            <span
              className={`h-3 w-3 rounded-full ${loading ? 'motion-skeleton' : tone === 'low' ? 'bg-success' : tone === 'normal' ? 'bg-warning' : 'bg-danger'}`}
            />
            <span className="relative">
              <span className={loading ? 'invisible' : ''}>
                {metric === 'electricity'
                  ? t(`studentUtilities.calendar.electricity.${tone}`)
                  : t(`studentUtilities.calendar.${tone}`)}
              </span>
              {loading && <Skeleton className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2" />}
            </span>
          </span>
        ))}
        {!loading && !records.length && (
          <span className="absolute left-4">{t('common.noData')}</span>
        )}
      </div>
    </section>
  )
}
