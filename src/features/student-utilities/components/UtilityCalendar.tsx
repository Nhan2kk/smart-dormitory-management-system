import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { UtilityConsumptionRecord, UtilityMetric } from '../../../common/types'

type UtilityCalendarProps = {
  metric: UtilityMetric
  month: string
  records: UtilityConsumptionRecord[]
  selectedDate: string
  locale: string
  onSelectDate: (date: string) => void
  onPreviousMonth: () => void
  onNextMonth: () => void
  canGoPrevious: boolean
  canGoNext: boolean
}

export function UtilityCalendar({
  metric,
  month,
  records,
  selectedDate,
  locale,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
  canGoPrevious,
  canGoNext,
}: UtilityCalendarProps) {
  const { t } = useTranslation()
  const [year, monthIndex] = month.split('-').map(Number)
  const firstDay = new Date(year, monthIndex - 1, 1).getDay()
  const daysInMonth = new Date(year, monthIndex, 0).getDate()
  const calendarCells = Math.ceil((firstDay + daysInMonth) / 7) * 7
  const trailingDays = calendarCells - firstDay - daysInMonth
  const weekRows = calendarCells / 7
  const recordByDay = new Map(records.map((record) => [Number(record.date.slice(-2)), record]))
  const weekDays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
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
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(year, monthIndex - 1, 1),
  )

  return (
    <section className="border-app-border bg-surface flex min-h-72 flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-3 py-2">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          <CalendarDays className="text-primary" size={19} />
          {t('studentUtilities.calendar.title', {
            resource: t(`studentUtilities.${metric}`).toLocaleLowerCase(locale),
          })}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canGoPrevious}
            onClick={onPreviousMonth}
            aria-label={t('studentUtilities.calendar.previousMonth')}
            className="border-app-border text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
          >
            <ChevronLeft size={17} />
          </button>
          <span className="text-app min-w-32 text-center font-medium">{monthLabel}</span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={onNextMonth}
            aria-label={t('studentUtilities.calendar.nextMonth')}
            className="border-app-border text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-40"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="border-app-border grid shrink-0 grid-cols-7 border-l border-t bg-surface-muted">
        {weekDays.map((day, index) => (
          <div
            key={`${day}-${index}`}
            className="border-app-border text-app-muted border-r border-b py-1.5 text-center font-medium"
          >
            {day}
          </div>
        ))}
      </div>

      <div
        className={`border-app-border grid min-h-0 flex-1 grid-cols-7 border-l ${weekRows === 6 ? 'grid-rows-6' : weekRows === 5 ? 'grid-rows-5' : 'grid-rows-4'}`}
      >
        {Array.from({ length: firstDay }, (_, index) => (
          <span key={`empty-${index}`} className="border-app-border border-r border-b" />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1
          const record = recordByDay.get(day)
          const value = record ? valueOf(record) : 0
          const date = `${month}-${String(day).padStart(2, '0')}`
          const selected = date === selectedDate
          return (
            <button
              key={date}
              type="button"
              onClick={() => record && onSelectDate(date)}
              disabled={!record}
              aria-pressed={selected}
              className={`border-app-border relative flex min-h-12 min-w-0 flex-col items-center justify-center border-r border-b p-1 text-center transition-colors ${record ? `${toneOf(value)} hover:brightness-95` : 'text-app-muted bg-surface'} ${selected ? 'ring-primary z-10 ring-2 ring-inset' : ''}`}
            >
              <strong className="font-semibold">{day}</strong>
              {record && (
                <span className="mt-0.5 text-[13px]">
                  {value.toLocaleString(locale, { maximumFractionDigits: 2 })} {unit}
                </span>
              )}
            </button>
          )
        })}
        {Array.from({ length: trailingDays }, (_, index) => (
          <span key={`trailing-${index}`} className="border-app-border border-r border-b" />
        ))}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-app-muted">
        {records.length === 0 ? (
          t('common.noData')
        ) : (
          <>
            {(['low', 'normal', 'high'] as const).map((tone) => (
              <span key={tone} className="flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${tone === 'low' ? 'bg-success' : tone === 'normal' ? 'bg-warning' : 'bg-danger'}`}
                />
                {metric === 'electricity'
                  ? t(`studentUtilities.calendar.electricity.${tone}`)
                  : t(`studentUtilities.calendar.${tone}`)}
              </span>
            ))}
          </>
        )}
      </div>
    </section>
  )
}
