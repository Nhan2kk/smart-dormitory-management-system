import { CalendarDays, ChevronDown, Droplets, Zap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  MOCK_STUDENT_UTILITY_CHARTS,
  MOCK_STUDENT_UTILITY_HISTORY,
  MOCK_STUDENT_UTILITY_SUMMARIES,
} from '../../../mocks/student-utilities.mock'
import type { UtilityMetric } from '../../../common/types'
import {
  ConsumptionHistoryCard,
  UtilityCalendar,
  UtilityDailyDetail,
  UtilityMonthlyOverview,
} from '../components'

const availableMonths = Object.keys(MOCK_STUDENT_UTILITY_SUMMARIES)

export function StudentUtilitiesPage() {
  const { t, i18n } = useTranslation()
  const [metric, setMetric] = useState<UtilityMetric>('electricity')
  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0])
  const [selectedDate, setSelectedDate] = useState(`${availableMonths[0]}-20`)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const summary = MOCK_STUDENT_UTILITY_SUMMARIES[selectedMonth]
  const monthRecords = MOCK_STUDENT_UTILITY_HISTORY.filter((record) =>
    record.date.startsWith(selectedMonth),
  )
  const selectedRecord = monthRecords.find((record) => record.date === selectedDate)
  const selectedMonthIndex = availableMonths.indexOf(selectedMonth)

  const formatMonth = (value: string) => {
    const [year, month] = value.split('-').map(Number)
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
      new Date(year, month - 1, 1),
    )
  }

  const selectMonth = (month: string) => {
    const records = MOCK_STUDENT_UTILITY_HISTORY.filter((record) => record.date.startsWith(month))
    setSelectedMonth(month)
    setSelectedDate(records[Math.min(19, records.length - 1)]?.date ?? `${month}-01`)
  }

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app flex items-center gap-2 text-[22px] font-semibold">
          <Zap className="text-primary" size={24} />
          {t('studentUtilities.title')}
        </h1>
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
          <ChevronDown className="text-app-muted pointer-events-none absolute right-3" size={15} />
        </label>
      </header>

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

      <UtilityMonthlyOverview
        metric={metric}
        summary={summary}
        records={monthRecords}
        locale={locale}
      />

      <div className="grid shrink-0 gap-3 xl:min-h-0 xl:flex-[1.35] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <UtilityCalendar
          metric={metric}
          month={selectedMonth}
          records={monthRecords}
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
          series={MOCK_STUDENT_UTILITY_CHARTS.day}
          locale={locale}
        />
      </div>

      <div className="shrink-0 xl:min-h-0 xl:flex-[0.85] xl:overflow-hidden">
        <ConsumptionHistoryCard
          metric={metric}
          records={monthRecords}
          locale={locale}
          onSelectRecord={(record) => setSelectedDate(record.date)}
        />
      </div>
    </div>
  )
}
