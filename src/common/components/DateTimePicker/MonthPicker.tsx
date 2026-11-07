import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Tháng đã chọn: `month` từ 1 đến 12. */
export type MonthValue = { year: number; month: number }

/**
 * Chọn một tháng bất kỳ: nút hiển thị "Tháng 11/2026", bấm mở bảng có nút chuyển năm và lưới 12 tháng.
 * `min`/`max` (nếu có) chặn các tháng ngoài khoảng.
 */
export function MonthPicker({
  value,
  onChange,
  min,
  max,
  className = '',
  ariaLabel,
}: {
  value: MonthValue
  onChange: (value: MonthValue) => void
  min?: MonthValue
  max?: MonthValue
  className?: string
  ariaLabel?: string
}) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(value.year)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const key = (v: MonthValue) => v.year * 12 + v.month
  const disabled = (month: number) => {
    const k = key({ year: viewYear, month })
    return (min != null && k < key(min)) || (max != null && k > key(max))
  }
  const monthName = (month: number) =>
    new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString(i18n.language, {
      month: 'short',
      timeZone: 'UTC',
    })
  const label = t('monthPicker.value', {
    month: String(value.month).padStart(2, '0'),
    year: value.year,
  })

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}: ${label}` : label}
        onClick={() => {
          setViewYear(value.year)
          setOpen((v) => !v)
        }}
        className="border-app-border bg-surface text-app flex h-10 w-full items-center gap-2 rounded-lg border px-3 text-sm font-medium focus:ring-2 focus:ring-[var(--color-app-border)] focus:outline-none"
      >
        <CalendarDays size={16} className="text-app-muted shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-left">{label}</span>
        <ChevronDown
          size={14}
          className={`text-app-muted shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel ?? t('monthPicker.title')}
          className="border-app-border bg-surface absolute right-0 z-50 mt-1 w-64 rounded-xl border p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              disabled={min != null && viewYear <= min.year}
              aria-label={t('monthPicker.previousYear')}
              className="text-app hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-lg disabled:opacity-40"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="text-app font-semibold">{viewYear}</span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              disabled={max != null && viewYear >= max.year}
              aria-label={t('monthPicker.nextYear')}
              className="text-app hover:bg-surface-muted grid h-8 w-8 place-items-center rounded-lg disabled:opacity-40"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
              const selected = value.year === viewYear && value.month === month
              return (
                <button
                  key={month}
                  type="button"
                  disabled={disabled(month)}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange({ year: viewYear, month })
                    setOpen(false)
                  }}
                  className={`rounded-lg px-2 py-2 text-sm capitalize transition disabled:cursor-not-allowed disabled:opacity-40 ${selected ? 'btn-sidebar font-semibold' : 'text-app hover:bg-surface-muted'}`}
                >
                  {monthName(month)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
