import { AlertTriangle, Clock3, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RoomUtilityBill } from '../../../common/types'
import { levelLabelKey } from '../utils/warning-level'

/** Cảnh báo của các hóa đơn chưa đóng (mức 1/2/3, ghi lỗi) hiển thị trên đầu trang điện nước của sinh viên. */
export function RoomUtilityWarnings({
  bills,
  onReport,
  onPay,
}: {
  bills: RoomUtilityBill[]
  onReport: (bill: RoomUtilityBill) => void
  onPay: (id: string) => void
}) {
  const { t, i18n } = useTranslation()
  // Mốc "bây giờ" chụp lúc mở trang; banner được dựng lại mỗi lần tải lại hóa đơn.
  const [now] = useState(() => Date.now())
  const time = (v: string) =>
    new Date(v).toLocaleString(i18n.language, {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  const money = (v: number) => new Intl.NumberFormat(i18n.language).format(v) + ' ₫'
  const warned = bills.filter(
    (bill) => bill.status !== 'PAID' && (bill.warningLevel > 0 || bill.status === 'OVERDUE'),
  )
  if (!warned.length) return null
  return (
    <div className="flex shrink-0 flex-col gap-2" role="alert">
      {warned.map((bill) => {
        const messages: string[] = []
        if (bill.status !== 'OVERDUE') {
          const hours = Math.max(1, Math.round((new Date(bill.dueAt).getTime() - now) / 3_600_000))
          messages.push(
            t('roomUtility.banner.level1', {
              hours,
              amount: money(bill.amount),
              due: time(bill.dueAt),
            }),
          )
        } else if (bill.warningLevel >= 2 && !bill.violationRecordedAt) {
          messages.push(
            t('roomUtility.banner.level2', {
              days: bill.overdueDays,
              deadline: time(bill.violationAt),
            }),
          )
        } else if (!bill.violationRecordedAt) {
          messages.push(t('roomUtility.banner.overdue', { days: bill.overdueDays }))
        }
        if (bill.violationRecordedAt)
          messages.push(
            t(
              bill.violationTarget === 'REPRESENTATIVE'
                ? 'roomUtility.banner.violationRepresentative'
                : 'roomUtility.banner.violationRoom',
              { amount: money(bill.amount) },
            ),
          )
        if (bill.warningLevel >= 3) messages.push(t('roomUtility.banner.level3'))
        const danger = bill.status === 'OVERDUE'
        const Icon = bill.warningLevel >= 3 ? ShieldAlert : danger ? AlertTriangle : Clock3
        return (
          <div
            key={bill.id}
            className={`${danger ? 'soft-danger' : 'soft-warning'} flex flex-wrap items-start justify-between gap-3 rounded-lg p-3 text-[13px]`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {t('roomUtility.room')} {bill.roomCode} · {t(levelLabelKey(bill))}
                </p>
                {messages.map((message) => (
                  <p key={message}>{message}</p>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {bill.canPay && (
                <button
                  className="bg-primary text-on-primary rounded px-3 py-1.5"
                  onClick={() => onPay(bill.id)}
                >
                  {t('roomUtility.payment')}
                </button>
              )}
              {bill.canReport && (
                <button
                  className="bg-surface text-app rounded border px-3 py-1.5"
                  onClick={() => onReport(bill)}
                >
                  {t('roomUtility.reportAction')}
                </button>
              )}
              {bill.reported && <span className="self-center">{t('roomUtility.reported')}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
