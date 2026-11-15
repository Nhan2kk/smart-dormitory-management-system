import { DatePicker } from '../../../common/components/DateTimePicker'
import { CalendarDays, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import { todayIso } from '../../../common/components/RoomTransferRequest/RoomTransferFields'
import type { RoomTransferRequest } from '../../../common/types'
import { RequiredMark } from '../../../common/components/RequiredMark'

/**
 * Modal BQL tiếp nhận yêu cầu chuyển phòng: xem ngày sinh viên đề xuất, chốt (hoặc đổi) ngày kiểm tra tài
 * sản phòng cũ. Ngày phải ≥ hôm nay; sau khi xác nhận, ngày này được gửi lại cho sinh viên.
 */
export function TransferScheduleModal({
  request,
  formatDate,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  request: RoomTransferRequest
  formatDate: (value: string) => string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (inspectionDate: string, note: string) => void
}) {
  const { t } = useTranslation()
  const min = todayIso()
  const preferred = request.preferredInspectionDate
  const [date, setDate] = useState(preferred && preferred >= min ? preferred : '')
  const [note, setNote] = useState('')
  const valid = Boolean(date) && date >= min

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
            {t('roomTransfer.scheduleModal.title')}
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
          <p className="text-app-muted leading-5">{t('roomTransfer.scheduleModal.hint')}</p>
          <dl className="border-app-border bg-surface-muted grid gap-2 rounded-lg border p-3">
            <div className="flex justify-between gap-3">
              <dt className="text-app-muted">{t('roomTransfer.details.currentRoom')}</dt>
              <dd className="text-app font-semibold">
                {request.currentLocation.room} · {request.currentLocation.building}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-app-muted">
                {t('roomTransfer.details.preferredInspectionDate')}
              </dt>
              <dd className="text-app font-semibold">{preferred ? formatDate(preferred) : '—'}</dd>
            </div>
          </dl>
          <label className="block">
            <span className="text-app mb-1 flex items-center gap-1.5 font-semibold">
              <CalendarDays size={15} /> {t('roomTransfer.details.inspectionDate')}
              <RequiredMark />
            </span>
            <DatePicker
              min={min}
              value={date}
              onChange={(value) => setDate(value)}
              className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
            />
            <span className="text-app-muted mt-1 block">
              {t('roomTransfer.scheduleModal.rule')}
            </span>
          </label>
          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('roomTransfer.details.processingNote')}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('roomTransfer.details.notePlaceholder')}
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
            {t('roomTransfer.actions.accept')}
          </Button>
        </div>
      </div>
    </div>
  )
}
