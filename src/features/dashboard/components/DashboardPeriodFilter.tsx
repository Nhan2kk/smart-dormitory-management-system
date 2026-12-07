import { CalendarDays } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DateRangeCalendar } from '../../../common/components/DateTimePicker'
import { FloatingLayer } from '../../../common/components'
import type { AdminDashboardRange } from '../../../common/types'
import { toIntlLocale } from '../utils/format'
import {
  DASHBOARD_PRESET_PERIODS,
  MAX_CUSTOM_RANGE_DAYS,
  countDays,
  parseDateKey,
  toDateKey,
} from '../utils/period'

type DashboardPeriodFilterProps = {
  range: AdminDashboardRange
  onPresetChange: (period: (typeof DASHBOARD_PRESET_PERIODS)[number]) => void
  onCustomChange: (from: string, to: string) => void
}

/** Bộ lọc thời gian: segmented control có thanh trượt cho các kỳ cố định + khoảng tùy chọn. */
export function DashboardPeriodFilter({
  range,
  onPresetChange,
  onCustomChange,
}: DashboardPeriodFilterProps) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ from: range.from, to: range.to })
  const activeIndex = DASHBOARD_PRESET_PERIODS.findIndex((period) => period === range.period)
  const isCustom = range.period === 'custom'
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const formatDay = (value: string) =>
    new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(
      parseDateKey(value),
    )

  const openCustom = () => {
    setDraft({ from: range.from, to: range.to })
    setOpen((value) => !value)
  }

  const applyCustom = (from: string, to: string) => {
    const draft = { from, to }
    if (!draft.from || !draft.to || draft.from > draft.to) {
      notify(t('dashboard.admin.customRange.invalid'), 'error')
      return
    }
    if (countDays(draft.from, draft.to) > MAX_CUSTOM_RANGE_DAYS) {
      notify(t('dashboard.admin.customRange.tooLong'), 'error')
      return
    }
    onCustomChange(draft.from, draft.to)
    setOpen(false)
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div
        role="radiogroup"
        aria-label={t('dashboard.admin.customRange.title')}
        className="bg-surface border-app-border relative hidden grid-cols-5 rounded-xl border p-1 md:grid"
      >
        <span
          aria-hidden="true"
          style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` } as CSSProperties}
          className={`dashboard-segment-indicator is-solid absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-lg ${isCustom ? 'opacity-0' : 'opacity-100'}`}
        />
        {DASHBOARD_PRESET_PERIODS.map((period) => {
          const active = range.period === period
          return (
            <button
              key={period}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onPresetChange(period)}
              className={`relative z-10 rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap ${active ? 'text-on-primary' : 'text-app-muted hover:text-app'}`}
            >
              {t(`dashboard.admin.periods.${period}`)}
            </button>
          )
        })}
      </div>

      <button
        ref={setAnchor}
        type="button"
        onClick={openCustom}
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-medium whitespace-nowrap ${isCustom ? 'bg-primary text-on-primary border-transparent' : 'bg-surface border-app-border text-app-muted hover:text-app'}`}
      >
        <CalendarDays size={16} />
        <span>
          {isCustom
            ? `${formatDay(range.from)} – ${formatDay(range.to)}`
            : t('dashboard.admin.periods.custom')}
        </span>
      </button>

      <FloatingLayer
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-end"
        offset={8}
        fitContent
        className="date-range-popover"
      >
        {open && (
          <DateRangeCalendar
            from={draft.from}
            to={draft.to}
            max={toDateKey(new Date())}
            selectionMode="range"
            onSelect={applyCustom}
          />
        )}
      </FloatingLayer>
    </div>
  )
}
