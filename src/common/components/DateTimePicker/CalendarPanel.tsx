// Lucian UX/UI Prompt #030 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#030
// Chuyển sang React và token dự án; dùng ngày thật, giới hạn nghiệp vụ và tuần bắt đầu thứ Hai.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  calendarDays,
  dayAllowed,
  parseDay,
  shiftDay,
  shiftMonth,
  todayInVietnam,
} from './calendar-utils'
import './calendar.css'

export function CalendarPanel({
  value,
  from = '',
  to = '',
  min,
  max,
  onPick,
  onHover,
}: {
  value: string
  from?: string
  to?: string
  min?: string
  max?: string
  onPick: (value: string) => void
  onHover?: (value: string) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'vi-VN'
  const today = todayInVietnam()
  const initial = value || from || to || today
  const bounded =
    min && initial < min.slice(0, 10)
      ? min.slice(0, 10)
      : max && initial > max.slice(0, 10)
        ? max.slice(0, 10)
        : initial
  const [month, setMonth] = useState(bounded.slice(0, 7))
  const [focus, setFocus] = useState(bounded)
  const [direction, setDirection] = useState(1)
  const cells = calendarDays(month)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const year = Number(month.slice(0, 4))
  const monthNumber = Number(month.slice(5, 7))
  const firstEnabled = cells.find((day) => dayAllowed(day, min, max))
  const tabDay = cells.includes(focus) && dayAllowed(focus, min, max) ? focus : firstEnabled
  const initialFocus = useRef(bounded)
  useEffect(() => {
    buttons.current.get(initialFocus.current)?.focus()
  }, [])
  const navigate = (next: string) => {
    if (min && next < min.slice(0, 10)) next = min.slice(0, 10)
    if (max && next > max.slice(0, 10)) next = max.slice(0, 10)
    setDirection(next.slice(0, 7) < month ? -1 : 1)
    setMonth(next.slice(0, 7))
    setFocus(next)
    requestAnimationFrame(() => buttons.current.get(next)?.focus())
  }
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>, day: string) => {
    const offset: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    let next = ''
    if (event.key in offset) next = shiftDay(day, offset[event.key])
    else if (event.key === 'Home') next = shiftDay(day, -((parseDay(day)!.getUTCDay() + 6) % 7))
    else if (event.key === 'End') next = shiftDay(day, 6 - ((parseDay(day)!.getUTCDay() + 6) % 7))
    else if (event.key === 'PageUp') next = shiftMonth(day, event.shiftKey ? -12 : -1)
    else if (event.key === 'PageDown') next = shiftMonth(day, event.shiftKey ? 12 : 1)
    if (next) {
      event.preventDefault()
      navigate(next)
    }
  }
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, m - 1, 1)),
    )
  return (
    <div className="calendar-panel p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="calendar-month-title text-app">
          <span key={month}>
            {monthName(monthNumber)} {year}
          </span>
        </h3>
        <div className="flex shrink-0 gap-1">
          {[-1, 1].map((delta) => (
            <button
              key={delta}
              type="button"
              aria-label={t(delta < 0 ? 'dateTimePicker.prevMonth' : 'dateTimePicker.nextMonth')}
              disabled={
                delta < 0
                  ? Boolean(min && month <= min.slice(0, 7))
                  : Boolean(max && month >= max.slice(0, 7))
              }
              onClick={() => navigate(shiftMonth(`${month}-01`, delta))}
              className="calendar-nav bg-surface-muted text-app grid h-8 w-8 place-items-center rounded-full disabled:opacity-30"
            >
              {delta < 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          ))}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {monthName(monthNumber)} {year}
      </span>
      <div className="calendar-weekdays grid grid-cols-7" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="text-app-muted py-1 text-center text-xs font-semibold">
            {locale === 'vi-VN'
              ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i]
              : new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(
                  new Date(Date.UTC(2024, 0, 1 + i)),
                )}
          </span>
        ))}
      </div>
      <div
        key={month}
        className={`calendar-grid ${direction < 0 ? 'calendar-back' : ''} grid grid-cols-7`}
        role="group"
        aria-label={`${monthName(monthNumber)} ${year}`}
        onMouseLeave={() => onHover?.('')}
      >
        {cells.map((day) => {
          const selected = day === value || (from && day === from) || (to && day === to)
          const lower = from && to ? (from < to ? from : to) : ''
          const upper = from && to ? (from < to ? to : from) : ''
          const inRange = lower && day >= lower && day <= upper
          const disabled = !dayAllowed(day, min, max)
          return (
            <div
              key={day}
              className={`calendar-cell ${inRange ? 'calendar-in-range' : ''} ${day === lower ? 'calendar-range-start' : ''} ${day === upper ? 'calendar-range-end' : ''}`}
            >
              <button
                ref={(node) => {
                  if (node) buttons.current.set(day, node)
                  else buttons.current.delete(day)
                }}
                type="button"
                tabIndex={day === tabDay ? 0 : -1}
                aria-pressed={Boolean(selected)}
                aria-current={day === today ? 'date' : undefined}
                aria-label={new Intl.DateTimeFormat(locale, {
                  dateStyle: 'full',
                  timeZone: 'UTC',
                }).format(parseDay(day)!)}
                disabled={disabled}
                onFocus={() => {
                  setFocus(day)
                  onHover?.(day)
                }}
                onMouseEnter={() => {
                  if (!disabled) onHover?.(day)
                }}
                onKeyDown={(e) => keyDown(e, day)}
                onClick={() => {
                  setFocus(day)
                  onPick(day)
                }}
                className={`calendar-day ${selected ? 'calendar-selected bg-primary text-on-primary font-semibold' : day.slice(0, 7) === month ? 'text-app' : 'text-app-muted opacity-50'}`}
              >
                {Number(day.slice(8))}
                {day === today && <span className="calendar-today" />}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
