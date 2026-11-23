// Lucian UX/UI Prompt #030 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#030
import { CalendarDays } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'
import { Skeleton } from '../Motion/Skeleton'
import { CalendarPanel } from './CalendarPanel'
import { clampDateTime, dayAllowed, displayDay, parseDay, todayInVietnam } from './calendar-utils'

export interface DateTimePickerProps {
  /** Chuỗi local YYYY-MM-DDTHH:mm; DatePicker dùng YYYY-MM-DD. Không tự đổi múi giờ. */
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  className?: string
  id?: string
  name?: string
  'aria-label'?: string
  /** Đơn vị giây; 3600 = tròn giờ như input cũ. */
  step?: number | string
  /** Giá trị đang được tải (ví dụ form sửa): ô hiện skeleton, không mở lịch. */
  loading?: boolean
}
export function DatePicker(props: DateTimePickerProps) {
  return <DateField {...props} dateOnly />
}
export function DateTimePicker(props: DateTimePickerProps) {
  return <DateField {...props} />
}

function DateField({
  value,
  onChange,
  min,
  max,
  placeholder,
  disabled,
  required,
  className = '',
  id,
  name,
  step = 60,
  'aria-label': label,
  loading = false,
  dateOnly = false,
}: DateTimePickerProps & { dateOnly?: boolean }) {
  const { t } = useTranslation()
  const generatedId = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => {
    setOpen(false)
    anchor?.focus()
  }, [anchor])
  const selectedDay = parseDay(value.slice(0, 10)) ? value.slice(0, 10) : ''
  const hour =
    selectedDay && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? Number(value.slice(11, 13)) : 0
  const minute = selectedDay && value.includes('T') ? Number(value.slice(14, 16)) : 0
  const commit = (day: string, h = hour, m = minute) => {
    if (!dayAllowed(day, min, max)) return
    onChange(
      dateOnly
        ? day
        : clampDateTime(
            `${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
            min,
            max,
            Number(step),
          ),
    )
    if (dateOnly) close()
  }
  const display = selectedDay
    ? `${displayDay(selectedDay)}${dateOnly ? '' : ` ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`}`
    : ''
  const accessibleLabel =
    label ||
    placeholder ||
    t(dateOnly ? 'dateTimePicker.datePlaceholder' : 'dateTimePicker.placeholder')
  return (
    <div className="relative min-w-0">
      <button
        ref={setAnchor}
        id={id ?? generatedId}
        type="button"
        disabled={disabled || loading}
        aria-busy={loading}
        aria-label={accessibleLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${generatedId}-dialog`}
        aria-required={required}
        onClick={() => setOpen((current) => !current)}
        className={`border-app-border bg-surface text-app focus-token flex w-full min-w-0 items-center justify-between gap-2 h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 text-left disabled:cursor-not-allowed ${loading ? 'cursor-progress' : 'disabled:opacity-60'} ${className}`}
      >
        <span className={`relative min-w-0 truncate ${display ? '' : 'text-app-muted'}`}>
          <span className={loading ? 'invisible' : ''}>{display || accessibleLabel}</span>
          {loading && <Skeleton className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2" />}
        </span>
        <CalendarDays size={16} className="text-app-muted shrink-0" />
      </button>
      {/* Proxy kiểm tra required thật của form; không dùng input type=hidden vì không được validate. */}
      <input
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0"
        name={name}
        value={value}
        onChange={() => {}}
        disabled={disabled}
        required={required}
        onInvalid={(event) => {
          event.preventDefault()
          anchor?.focus()
          setOpen(true)
        }}
      />
      <FloatingLayer
        id={`${generatedId}-dialog`}
        anchor={anchor}
        open={open && !disabled && !loading}
        onClose={close}
        role="dialog"
        aria-label={accessibleLabel}
        placement="bottom-start"
        fitContent
        className="date-range-popover"
      >
        <div className="date-range-content">
          <CalendarPanel value={selectedDay} min={min} max={max} onPick={commit} />
        </div>
        {!dateOnly && (
          <div className="border-app-border flex items-center justify-between gap-4 border-t px-3 py-2">
            {(['hour', 'minute'] as const).map((part) => (
              <label key={part} className="text-app-muted flex items-center gap-2 text-[13px]">
                {t(`dateTimePicker.${part}`)}
                <select
                  className="border-app-border text-app rounded-md border px-2 py-1"
                  aria-label={t(`dateTimePicker.${part}`)}
                  value={part === 'hour' ? hour : minute}
                  onChange={(e) =>
                    commit(
                      selectedDay || todayInVietnam(),
                      part === 'hour' ? Number(e.target.value) : hour,
                      part === 'minute' ? Number(e.target.value) : minute,
                    )
                  }
                >
                  {Array.from(
                    { length: part === 'hour' ? 24 : Number(step) >= 3600 ? 1 : 60 },
                    (_, i) => (
                      <option key={i} value={i}>
                        {String(i).padStart(2, '0')}
                      </option>
                    ),
                  )}
                </select>
              </label>
            ))}
          </div>
        )}
        {!dateOnly && (
          <div className="border-app-border flex items-center justify-between gap-3 border-t px-3 py-2 text-[13px]">
            <button
              type="button"
              className="text-app-muted rounded-md px-2 py-1 hover:bg-surface-muted"
              onClick={() => {
                onChange('')
                close()
              }}
            >
              {t('dateTimePicker.clear')}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!dayAllowed(todayInVietnam(), min, max)}
                className="text-primary rounded-md px-2 py-1 disabled:opacity-30"
                onClick={() => commit(todayInVietnam())}
              >
                {t('dateTimePicker.today')}
              </button>
              <button
                type="button"
                className="bg-primary text-on-primary rounded-lg px-3 py-1.5"
                onClick={close}
              >
                {t('dateTimePicker.done')}
              </button>
            </div>
          </div>
        )}
      </FloatingLayer>
    </div>
  )
}
