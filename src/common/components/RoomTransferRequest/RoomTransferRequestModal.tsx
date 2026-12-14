import { X } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { EMPTY_ROOM_TRANSFER_DRAFT } from '../../constants'
import type { RoomTransferFormDraft, RoomTransferPlace } from '../../types'
import { Button } from '../Button/button'
import { RoomTransferFields, todayIso } from './RoomTransferFields'

interface RoomTransferRequestModalProps {
  currentLocation: RoomTransferPlace
  isSubmitting?: boolean
  /** Hiện thay cho form khi sinh viên chưa đủ điều kiện gửi (còn là trưởng phòng, còn công nợ). */
  blocker?: ReactNode
  onClose: () => void
  onSubmit: (draft: RoomTransferFormDraft) => void
}

/**
 * Modal tạo yêu cầu chuyển phòng dùng chung, giữ đúng luồng của trang
 * "Yêu cầu của tôi" để mọi nơi trong hệ thống gửi yêu cầu theo cùng một cách.
 */
export function RoomTransferRequestModal({
  currentLocation,
  isSubmitting = false,
  blocker,
  onClose,
  onSubmit,
}: RoomTransferRequestModalProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<RoomTransferFormDraft>(EMPTY_ROOM_TRANSFER_DRAFT)
  const update = <K extends keyof RoomTransferFormDraft>(key: K, value: RoomTransferFormDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit(draft)
  }

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        // Chỉ đóng modal khi click thẳng vào overlay, không đóng khi click vào nội dung bên trong
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex items-start justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-app text-[18px] font-semibold">
              {t('studentRequests.form.roomTransfer.title')}
            </h2>
            <p className="text-app-muted mt-1">{t('studentRequests.form.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-1"
          >
            <X size={18} />
          </button>
        </div>
        {blocker}
        {/* Chỉ ẩn để giữ nội dung đã nhập khi phải xử lý công nợ giữa chừng. */}
        <form
          onSubmit={handleSubmit}
          className={blocker ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}
        >
          <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
            <div className="mb-5 flex items-center justify-center gap-3">
              <span className="bg-primary text-on-primary grid h-6 w-6 place-items-center rounded-full font-semibold">
                1
              </span>
              <span className="text-primary font-semibold">
                {t('studentRequests.form.information')}
              </span>
              <span className="bg-app-border h-px w-24" />
              <span className="bg-surface-muted text-app-muted grid h-6 w-6 place-items-center rounded-full font-semibold">
                2
              </span>
              <span className="text-app-muted">{t('studentRequests.form.confirm')}</span>
            </div>
            <RoomTransferFields currentLocation={currentLocation} draft={draft} update={update} />
          </div>
          <div className="border-app-border flex justify-end gap-2 border-t p-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !draft.preferredInspectionDate ||
                draft.preferredInspectionDate < todayIso() ||
                (draft.priceDifferenceRequired && !draft.priceDifferenceAcknowledged)
              }
            >
              {isSubmitting ? t('checkIn.submitting') : t('studentRequests.form.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
