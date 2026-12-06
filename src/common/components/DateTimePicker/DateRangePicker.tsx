// Lucian UX/UI Prompt #030 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#030
// Chỉ áp dụng khi chọn đủ ngày; đóng lịch giữa chừng thì bỏ bản nháp.
import { CalendarDays } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'
import { Skeleton } from '../Motion/Skeleton'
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
  /** Đang tải: ô chọn hiện skeleton và không mở lịch; lịch nhúng thì ô ngày hiện skeleton. */
  loading?: boolean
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
        aria-busy={props.loading}
        disabled={props.loading}
        onClick={() => setOpen(!open)}
        className="border-app-border bg-surface text-app focus-token flex w-full min-w-0 items-center justify-between gap-2 h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-left disabled:cursor-progress"
      >
        <span className={`relative truncate ${display ? '' : 'text-app-muted'}`}>
          <span className={props.loading ? 'invisible' : ''}>
            {display || props.placeholder || label}
          </span>
          {props.loading && (
            <Skeleton className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2" />
          )}
        </span>
        <CalendarDays size={16} className="shrink-0" />
      </button>
      <FloatingLayer
        id={id}
        role="dialog"
        aria-label={label}
        anchor={anchor}
        open={open && !props.loading}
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
  loading = false,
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
            <CalendarDays size={20} className="date-range-pill-icon" aria-hidden="true" />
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
        loading={loading}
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
