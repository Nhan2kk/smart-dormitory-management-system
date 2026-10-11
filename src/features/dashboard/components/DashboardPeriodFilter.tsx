import { CalendarDays } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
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

const inputClass =
  'bg-surface-muted text-app min-w-0 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/30'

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

  const applyCustom = () => {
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
        className="bg-surface-muted relative hidden grid-cols-5 rounded-xl p-1 md:grid"
      >
        <span
          aria-hidden="true"
          style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` } as CSSProperties}
          className={`dashboard-segment-indicator bg-surface absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-lg ${isCustom ? 'opacity-0' : 'opacity-100'}`}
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
              className={`relative z-10 rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap ${active ? 'text-primary' : 'text-app-muted hover:text-app'}`}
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
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium whitespace-nowrap ${isCustom ? 'bg-primary text-on-primary' : 'bg-surface-muted text-app-muted hover:text-app'}`}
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
        className="bg-surface z-[90] w-72 rounded-2xl p-4 shadow-card-hover"
      >
        <p className="text-app mb-3 text-sm font-semibold">
          {t('dashboard.admin.customRange.title')}
        </p>
        <div className="grid gap-3">
          <label className="grid gap-1">
            <span className="text-app-muted text-[13px]">
              {t('dashboard.admin.customRange.from')}
            </span>
            <input
              type="date"
              value={draft.from}
              max={draft.to || toDateKey(new Date())}
              onChange={(event) => setDraft((value) => ({ ...value, from: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-app-muted text-[13px]">
              {t('dashboard.admin.customRange.to')}
            </span>
            <input
              type="date"
              value={draft.to}
              min={draft.from || undefined}
              max={toDateKey(new Date())}
              onChange={(event) => setDraft((value) => ({ ...value, to: event.target.value }))}
              className={inputClass}
            />
          </label>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-app-muted hover:text-app rounded-lg px-3 py-1.5 text-[13px] font-medium"
          >
            {t('dashboard.admin.customRange.cancel')}
          </button>
          <button
            type="button"
            onClick={applyCustom}
            className="bg-primary text-on-primary rounded-lg px-3 py-1.5 text-[13px] font-medium hover:opacity-90"
          >
            {t('dashboard.admin.customRange.apply')}
          </button>
        </div>
      </FloatingLayer>
    </div>
  )
}
