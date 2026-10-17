// Lucian UX/UI Prompt #030 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#030
// Chỉ áp dụng khi chọn đủ ngày; đóng lịch giữa chừng thì bỏ bản nháp.
import { CalendarDays } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'
import { CalendarPanel } from './CalendarPanel'
import { dayAllowed, displayDay, orderRange, pickRange } from './calendar-utils'

export interface DateRangePickerProps {
  from: string
  to: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
  /** Chế độ do màn hình gọi quyết định; người dùng không chuyển chế độ trên UI. */
  selectionMode?: 'range' | 'single'
  min?: string
  max?: string
  ariaLabel?: string
  placeholder?: string
}

export function DateRangePicker(props: DateRangePickerProps) {
  const { t } = useTranslation()
  const id = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => {
    setOpen(false)
    anchor?.focus()
  }, [anchor])
  const { from, to } = props
  const label =
    props.ariaLabel ||
    t(
      props.selectionMode === 'single'
        ? 'dateTimePicker.chooseSingle'
        : 'dateTimePicker.chooseRange',
    )
  const display =
    from && to
      ? from === to
        ? displayDay(from)
        : `${displayDay(from)} → ${displayDay(to)}`
      : from
        ? t('dateTimePicker.fromDate', { date: displayDay(from) })
        : to
          ? t('dateTimePicker.toDate', { date: displayDay(to) })
          : ''
  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="border-app-border bg-surface text-app focus-token flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left"
      >
        <span className={`truncate ${display ? '' : 'text-app-muted'}`}>
          {display || props.placeholder || label}
        </span>
        <CalendarDays size={16} className="shrink-0" />
      </button>
      <FloatingLayer
        id={id}
        role="dialog"
        aria-label={label}
        anchor={anchor}
        open={open}
        onClose={close}
        placement="bottom-start"
        fitContent
        className="date-range-popover rounded-2xl"
      >
        {open && (
          <DateRangeCalendar
            {...props}
            onSelect={(from, to) => {
              props.onFromChange(from)
              props.onToChange(to)
              close()
            }}
          />
        )}
      </FloatingLayer>
    </>
  )
}

export function DateRangeCalendar({
  from,
  to,
  onSelect,
  selectionMode: mode = 'range',
  min,
  max,
}: Omit<DateRangePickerProps, 'onFromChange' | 'onToChange'> & {
  onSelect: (from: string, to: string) => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(() =>
    mode === 'single' ? { from: from || to, to: from || to } : orderRange(from, to),
  )
  const [hover, setHover] = useState('')
  const preview =
    mode === 'range' && draft.from && !draft.to && hover ? orderRange(draft.from, hover) : draft
  return (
    <div className="date-range-content">
      <div className="date-range-pills">
        {(mode === 'single' ? (['from'] as const) : (['from', 'to'] as const)).map((part) => (
          <div
            key={part}
            className={`date-range-pill ${mode === 'single' || (draft.from && !draft.to ? part === 'to' : part === 'from') ? 'date-range-active' : ''}`}
          >
            <span className="text-app-muted text-xs">
              {t(
                mode === 'single'
                  ? 'dateTimePicker.day'
                  : part === 'from'
                    ? 'dateTimePicker.from'
                    : 'dateTimePicker.to',
              )}
            </span>
            <span className={`text-sm ${draft[part] ? '' : 'text-app-muted'}`}>
              {displayDay(draft[part]) || t('dateTimePicker.chooseDay')}
            </span>
          </div>
        ))}
      </div>
      <CalendarPanel
        value={mode === 'single' ? draft.from : ''}
        from={mode === 'range' ? preview.from : ''}
        to={mode === 'range' ? preview.to : ''}
        min={min}
        max={max}
        onHover={mode === 'range' ? setHover : undefined}
        onPick={(day) => {
          if (!dayAllowed(day, min, max)) return
          const next = mode === 'single' ? { from: day, to: day } : pickRange(draft, day)
          setHover('')
          setDraft(next)
          // Chọn khoảng cần đủ hai đầu; lần chọn đầu tiên chưa làm đổi bộ lọc.
          if (
            next.from &&
            next.to &&
            dayAllowed(next.from, min, max) &&
            dayAllowed(next.to, min, max)
          ) {
            onSelect(next.from, next.to)
          }
        }}
      />
      <span className="sr-only" aria-live="polite">
        {t(
          mode === 'single'
            ? 'dateTimePicker.chooseSingle'
            : draft.from && !draft.to
              ? 'dateTimePicker.chooseEnd'
              : 'dateTimePicker.chooseStart',
        )}
      </span>
    </div>
  )
}
