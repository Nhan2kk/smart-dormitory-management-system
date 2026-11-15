import { DatePicker } from '../../../common/components/DateTimePicker'
import { CalendarDays, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import type { RoomCheckoutRequest } from '../../../common/types'
import { getInspectionDateRange } from '../utils/inspectionDate'
import { RequiredMark } from '../../../common/components/RequiredMark'

/**
 * Modal BQL tiếp nhận yêu cầu trả phòng: xem ngày sinh viên đề xuất, chốt (hoặc đổi) ngày kiểm tra
 * phòng. Ngày phải ≥ hôm nay và < ngày dự kiến trả phòng. Sau khi xác nhận, ngày này được gửi lại
 * cho sinh viên.
 */
export function CheckoutScheduleModal({
  request,
  formatDate,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  request: RoomCheckoutRequest
  formatDate: (value: string) => string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (inspectionDate: string, note: string) => void
}) {
  const { t } = useTranslation()
  const { min, max } = getInspectionDateRange(request.expectedCheckoutDate)
  const preferred = request.preferredInspectionDate
  const [date, setDate] = useState(
    preferred && preferred >= min && preferred <= max ? preferred : '',
  )
  const [note, setNote] = useState('')
  const noValidDate = min > max
  const valid = Boolean(date) && date >= min && date <= max

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">
            {t('roomCheckout.scheduleModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <p className="text-app-muted leading-5">{t('roomCheckout.scheduleModal.hint')}</p>
          <dl className="border-app-border bg-surface-muted grid gap-2 rounded-lg border p-3">
            <div className="flex justify-between gap-3">
              <dt className="text-app-muted">{t('roomCheckout.details.expectedDate')}</dt>
              <dd className="text-app font-semibold">{formatDate(request.expectedCheckoutDate)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-app-muted">
                {t('roomCheckout.details.preferredInspectionDate')}
              </dt>
              <dd className="text-app font-semibold">{preferred ? formatDate(preferred) : '—'}</dd>
            </div>
          </dl>
          {noValidDate ? (
            <p className="soft-danger rounded-lg p-3 leading-5">
              {t('roomCheckout.scheduleModal.noValidDate')}
            </p>
          ) : (
            <label className="block">
              <span className="text-app mb-1 flex items-center gap-1.5 font-semibold">
                <CalendarDays size={15} /> {t('roomCheckout.details.inspectionDate')}
                <RequiredMark />
              </span>
              <DatePicker
                min={min}
                max={max}
                value={date}
                onChange={(value) => setDate(value)}
                className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
              />
              <span className="text-app-muted mt-1 block">
                {t('roomCheckout.scheduleModal.rule')}
              </span>
            </label>
          )}
          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('roomCheckout.details.processingNote')}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('roomCheckout.details.notePlaceholder')}
              rows={3}
              className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
            />
          </label>
        </div>
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={!valid || isSubmitting} onClick={() => onSubmit(date, note.trim())}>
            {t('roomCheckout.actions.accept')}
          </Button>
        </div>
      </div>
    </div>
  )
}
