import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'

export interface DateTimePickerProps {
  /** Giá trị dạng `YYYY-MM-DDTHH:mm` (giống `datetime-local`); chuỗi rỗng là chưa chọn. */
  value: string
  onChange: (value: string) => void
  /** Giá trị nhỏ nhất / lớn nhất cho phép, cùng định dạng với `value`. */
  min?: string
  max?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MINUTES = Array.from({ length: 60 }, (_, i) => i)

type Parts = { y: number; m: number; d: number; h: number; mi: number }
type DayParts = Pick<Parts, 'y' | 'm' | 'd'>

function parse(value: string): Parts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) return null
  return { y: +match[1], m: +match[2] - 1, d: +match[3], h: +match[4], mi: +match[5] }
}

const format = ({ y, m, d, h, mi }: Parts) => `${y}-${pad(m + 1)}-${pad(d)}T${pad(h)}:${pad(mi)}`
const dayKey = (p: DayParts) => `${p.y}-${pad(p.m + 1)}-${pad(p.d)}`

function nowParts(): Parts {
  const now = new Date()
  return {
    y: now.getFullYear(),
    m: now.getMonth(),
    d: now.getDate(),
    h: now.getHours(),
    mi: now.getMinutes(),
  }
}

/** Ô chọn ngày giờ: lịch tháng + cột giờ/phút, thay cho `input[type=datetime-local]`. */
export function DateTimePicker({
  value,
  onChange,
  min,
  max,
  placeholder,
  disabled,
  required,
  className = '',
}: DateTimePickerProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN'
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = useCallback(() => setOpen(false), [])

  const selected = parse(value)
  const [view, setView] = useState(() => {
    const base = selected ?? nowParts()
    return { y: base.y, m: base.m }
  })

  const clamp = (parts: Parts) => {
    let result = format(parts)
    if (min && result < min) result = min
    if (max && result > max) result = max
    return result
  }

  const commit = (patch: Partial<Parts>) => {
    const base = selected ?? { ...nowParts(), h: 0, mi: 0 }
    onChange(clamp({ ...base, ...patch }))
  }

  const toggle = () => {
    if (disabled) return
    if (!open) {
      const base = selected ?? nowParts()
      setView({ y: base.y, m: base.m })
    }
    setOpen(!open)
  }

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
        new Date(view.y, view.m, 1),
      ),
    [locale, view],
  )
  const weekdays = useMemo(() => {
    // 2024-01-01 là thứ Hai → tuần bắt đầu từ thứ Hai.
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)))
  }, [locale])

  const cells = useMemo(() => {
    const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7
    return Array.from({ length: 42 }, (_, i): DayParts => {
      const date = new Date(view.y, view.m, 1 - offset + i)
      return { y: date.getFullYear(), m: date.getMonth(), d: date.getDate() }
    })
  }, [view])

  const todayKey = dayKey(nowParts())
  const selectedKey = selected ? dayKey(selected) : ''
  const isDayDisabled = (p: DayParts) => {
    const key = dayKey(p)
    return Boolean((min && key < min.slice(0, 10)) || (max && key > max.slice(0, 10)))
  }
  const isHourDisabled = (h: number) => {
    if (!selected) return false
    const prefix = `${dayKey(selected)}T${pad(h)}:`
    return Boolean((min && `${prefix}59` < min) || (max && `${prefix}00` > max))
  }
  const isMinuteDisabled = (mi: number) => {
    if (!selected) return false
    const key = `${dayKey(selected)}T${pad(selected.h)}:${pad(mi)}`
    return Boolean((min && key < min) || (max && key > max))
  }

  const shiftMonth = (delta: number) => {
    const date = new Date(view.y, view.m + delta, 1)
    setView({ y: date.getFullYear(), m: date.getMonth() })
  }

  const display = selected
    ? `${pad(selected.d)}/${pad(selected.m + 1)}/${selected.y} ${pad(selected.h)}:${pad(selected.mi)}`
    : ''

  return (
    <div className={`relative ${className}`}>
      <button
        ref={setAnchor}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required={required}
        onClick={toggle}
        className="form-input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={display ? 'text-app' : 'text-app-muted'}>
          {display || placeholder || t('dateTimePicker.placeholder')}
        </span>
        <CalendarDays size={16} className="text-app-muted shrink-0" />
      </button>

      <FloatingLayer
        anchor={anchor}
        open={open}
        onClose={close}
        placement="bottom-start"
        role="dialog"
        className="w-max max-w-[calc(100vw-16px)]"
      >
        <div className="flex">
          <div className="w-[260px] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13px] font-semibold capitalize">{monthLabel}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label={t('dateTimePicker.prevMonth')}
                  onClick={() => shiftMonth(-1)}
                  className="interactive-muted text-app-muted rounded-md p-1"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label={t('dateTimePicker.nextMonth')}
                  onClick={() => shiftMonth(1)}
                  className="interactive-muted text-app-muted rounded-md p-1"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 text-center text-[13px]">
              {weekdays.map((label) => (
                <span key={label} className="text-app-muted py-1 font-medium">
                  {label}
                </span>
              ))}
              {cells.map((cell) => {
                const key = dayKey(cell)
                const isSelected = key === selectedKey
                const tone = isSelected
                  ? 'bg-primary text-on-primary font-semibold'
                  : `hover:bg-secondary/20 ${
                      key === todayKey ? 'border-secondary border ' : ''
                    }${cell.m === view.m ? 'text-app' : 'text-app-muted/60'}`
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isDayDisabled(cell)}
                    onClick={() => commit(cell)}
                    className={`mx-auto my-0.5 flex h-8 w-8 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent ${tone}`}
                  >
                    {cell.d}
                  </button>
                )
              })}
            </div>
          </div>

          <TimeColumn
            label={t('dateTimePicker.hour')}
            items={HOURS}
            active={selected?.h}
            isDisabled={isHourDisabled}
            onPick={(h) => commit({ h })}
          />
          <TimeColumn
            label={t('dateTimePicker.minute')}
            items={MINUTES}
            active={selected?.mi}
            isDisabled={isMinuteDisabled}
            onPick={(mi) => commit({ mi })}
          />
        </div>

        <div className="border-app-border flex items-center justify-between border-t px-3 py-2 text-[13px]">
          <button
            type="button"
            onClick={() => {
              onChange('')
              close()
            }}
            className="text-secondary hover:underline"
          >
            {t('dateTimePicker.clear')}
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const now = nowParts()
                onChange(clamp(now))
                setView({ y: now.y, m: now.m })
              }}
              className="text-secondary hover:underline"
            >
              {t('dateTimePicker.now')}
            </button>
            <button
              type="button"
              onClick={close}
              className="bg-primary text-on-primary rounded-md px-3 py-1 font-medium"
            >
              {t('dateTimePicker.done')}
            </button>
          </div>
        </div>
      </FloatingLayer>
    </div>
  )
}

function TimeColumn({
  label,
  items,
  active,
  isDisabled,
  onPick,
}: {
  label: string
  items: number[]
  active: number | undefined
  isDisabled: (value: number) => boolean
  onPick: (value: number) => void
}) {
  const activeRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="border-app-border flex w-[60px] flex-col border-l">
      <span className="text-app-muted py-2 text-center text-[13px] font-medium">{label}</span>
      <div
        className="max-h-[260px] flex-1 overflow-y-auto px-1 pb-2"
        role="listbox"
        aria-label={label}
      >
        {items.map((item) => (
          <button
            key={item}
            ref={item === active ? activeRef : undefined}
            type="button"
            role="option"
            aria-selected={item === active}
            disabled={isDisabled(item)}
            onClick={() => onPick(item)}
            className={`my-0.5 flex h-8 w-full items-center justify-center rounded-md text-[13px] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent ${
              item === active
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-app hover:bg-secondary/20'
            }`}
          >
            {pad(item)}
          </button>
        ))}
      </div>
    </div>
  )
}
