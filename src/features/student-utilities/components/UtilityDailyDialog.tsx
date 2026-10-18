import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type {
  UtilityChartPoint,
  UtilityConsumptionRecord,
  UtilityMetric,
} from '../../../common/types'
import { UtilityDailyDetail } from './UtilityDailyDetail'

/** Chỉ mở khi chọn ngày trên lịch; giữ focus trong popup và trả về ngày đã chọn khi đóng. */
export function UtilityDailyDialog({
  metric,
  record,
  series,
  locale,
  onClose,
}: {
  metric: UtilityMetric
  record: UtilityConsumptionRecord
  series: UtilityChartPoint[]
  locale: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const titleId = useId()
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = [
        ...(dialog.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [tabindex="0"]',
        ) ?? []),
      ]
      const first = items[0]
      const last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', keyDown)
    return () => {
      document.removeEventListener('keydown', keyDown)
      previousFocus?.focus()
    }
  }, [onClose])
  const date = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
  }).format(new Date(`${record.date}T12:00:00+07:00`))
  return createPortal(
    <div
      className="popup-overlay fixed inset-0 z-[80] grid place-items-center bg-black/40 p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="border-app-border bg-surface text-app flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-xl"
      >
        <header className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3">
          <h2 id={titleId} className="font-semibold">
            {t('studentUtilities.daily.title', { date })}
          </h2>
          <button
            type="button"
            aria-label={t('common.close')}
            className="focus-token hover:bg-surface-muted rounded-lg p-2"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <div className="h-[min(600px,75dvh)] overflow-y-auto p-3 [&>section]:h-full [&>section]:min-h-[440px]">
          <UtilityDailyDetail metric={metric} record={record} series={series} locale={locale} />
        </div>
      </div>
    </div>,
    document.body,
  )
}
