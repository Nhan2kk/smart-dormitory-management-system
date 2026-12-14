import { Crown, ReceiptText, RefreshCw, Zap } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../common/components'
import { formatVnd } from '../../../common/components/SepayPayment'
import type { Bill, DepartureCheck } from '../../../common/types'
import { BillPaymentModal } from '../../bills/components/BillPaymentModal'
import { RoomUtilityAccountEditor } from '../../room-utilities/components/RoomUtilityAccountEditor'
import { RoomUtilityPaymentModal } from '../../room-utilities/components/RoomUtilityPaymentModal'
import { formatVnDate } from '../../room-utilities/utils/bill-stage'

/**
 * Hiện thay cho form chuyển/trả phòng khi sinh viên còn là trưởng phòng hoặc còn công nợ: gửi đề nghị bàn giao và
 * thanh toán ngay tại đây, xử lý xong thì form tự mở.
 */
export function DepartureBlockers({
  check,
  isLoading,
  onReload,
  onClose,
}: {
  check: DepartureCheck
  isLoading: boolean
  onReload: () => void
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const [utilityBillId, setUtilityBillId] = useState<string | null>(null)
  const [bill, setBill] = useState<Bill | null>(null)
  // Kiểm tra lại khi đóng (không phải lúc tiền về) để sinh viên kịp xem màn báo đã thanh toán.
  const closePayment = () => {
    setUtilityBillId(null)
    setBill(null)
    onReload()
  }

  return (
    <>
      <div className="app-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-sm">
        <p className="soft-warning rounded-lg p-3">{t('studentRequests.departure.intro')}</p>

        {check.needsHandover && check.account && (
          <Task
            icon={<Crown size={18} />}
            title={t('studentRequests.departure.handoverTitle')}
            hint={t('studentRequests.departure.handoverHint')}
          >
            <RoomUtilityAccountEditor
              bare
              student
              roomId={check.account.roomId}
              account={check.account}
              onAccountChange={onReload}
            />
          </Task>
        )}

        {check.utilityBills.length > 0 && (
          <Task
            icon={<Zap size={18} />}
            title={t('studentRequests.departure.utilityTitle')}
            hint={t('studentRequests.departure.utilityHint')}
          >
            {check.utilityBills.map((item) => (
              <DebtRow
                key={item.id}
                label={`${item.roomCode} · ${t('roomUtility.periodRange', {
                  from: formatVnDate(item.periodFrom, locale, false),
                  to: formatVnDate(item.periodTo, locale),
                })}`}
                amount={item.amount}
                onPay={() => setUtilityBillId(item.id)}
              />
            ))}
          </Task>
        )}

        {check.bills.length > 0 && (
          <Task
            icon={<ReceiptText size={18} />}
            title={t('studentRequests.departure.debtTitle')}
            hint={t('studentRequests.departure.debtHint')}
          >
            {check.bills.map((item) => (
              <DebtRow
                key={item.id}
                label={item.title}
                amount={item.amount}
                onPay={() => setBill(item)}
              />
            ))}
          </Task>
        )}
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="button" disabled={isLoading} onClick={onReload}>
          <span className="flex items-center gap-2">
            <RefreshCw
              size={16}
              className={isLoading ? 'animate-spin motion-reduce:animate-none' : ''}
            />
            {t('studentRequests.departure.recheck')}
          </span>
        </Button>
      </div>

      {/* Gắn ra body để hộp QR không bị khung form cắt. Thẻ bọc chặn sự kiện chuột nổi lên lớp nền của form. */}
      {(utilityBillId || bill) &&
        createPortal(
          <div onMouseDown={(event) => event.stopPropagation()}>
            {utilityBillId && (
              <RoomUtilityPaymentModal
                billId={utilityBillId}
                onClose={closePayment}
                onPaid={() => undefined}
              />
            )}
            {bill && (
              <BillPaymentModal
                billId={bill.id}
                title={bill.title}
                onClose={closePayment}
                onPaid={() => undefined}
              />
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

function Task({
  icon,
  title,
  hint,
  children,
}: {
  icon: ReactNode
  title: string
  hint: string
  children: ReactNode
}) {
  return (
    <section className="border-app-border rounded-xl border p-4">
      <h3 className="text-app flex items-center gap-2 font-semibold">
        <span className="text-warning shrink-0">{icon}</span>
        {title}
      </h3>
      <p className="text-app-muted mt-1 leading-5">{hint}</p>
      <div className="mt-3 space-y-2">{children}</div>
    </section>
  )
}

function DebtRow({ label, amount, onPay }: { label: string; amount: number; onPay: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="bg-surface-muted flex flex-wrap items-center justify-between gap-3 rounded-lg p-3">
      <div className="min-w-0">
        <p className="text-app">{label}</p>
        <p className="text-app font-semibold">{formatVnd(amount)}</p>
      </div>
      <Button type="button" onClick={onPay}>
        {t('studentRequests.departure.pay')}
      </Button>
    </div>
  )
}
