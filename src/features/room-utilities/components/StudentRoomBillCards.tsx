import { Droplets, ReceiptText, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AnimatedNumber, SkeletonMobileCards } from '../../../common/components'
import type { RoomUtilityBill } from '../../../common/types'
import {
  SERVICE_TONE,
  STAGE_STYLE,
  formatMoney,
  formatVnDate,
  formatVnDateTime,
} from '../utils/bill-stage'

/**
 * Danh sách hóa đơn điện nước phòng dạng thẻ cho trang sinh viên (khung hẹp cạnh lịch tiêu thụ).
 * Mỗi thẻ: kỳ tính tiền, giai đoạn, số điện/nước, tổng tiền và phần mỗi người, hạn/mốc tiếp theo,
 * các nút thao tác. Bảng nhiều cột vẫn dùng ở màn quản lý.
 */
export function StudentRoomBillCards({
  rows,
  isLoading,
  onPay,
  onReport,
  onProofs,
  onDetail,
}: {
  rows: RoomUtilityBill[]
  isLoading: boolean
  onPay: (id: string) => void
  onReport: (bill: RoomUtilityBill) => void
  onProofs: (bill: RoomUtilityBill) => void
  onDetail: (bill: RoomUtilityBill) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const money = (v: number) => formatMoney(v, locale)
  const number = (v: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v)
  // Nút viền theo màu hệ thống; dùng ring thay cho border vì cổng sinh viên ẩn border-app-border trong thẻ.
  const outline =
    'text-primary ring-primary/55 hover:bg-primary/8 focus-token rounded-lg px-3 py-1.5 font-medium ring-1 transition-colors ring-inset'

  // Lần tải đầu: hiện thẻ skeleton thay cho khung trống.
  if (isLoading && !rows.length)
    return (
      <div className="flex flex-col gap-2 p-3">
        <SkeletonMobileCards count={3} />
      </div>
    )

  if (!rows.length)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <span className="bg-surface-muted text-primary grid h-14 w-14 place-items-center rounded-full">
          <ReceiptText size={26} aria-hidden="true" />
        </span>
        <p className="text-app text-[15px] font-semibold">{t('roomUtility.empty')}</p>
        <p className="text-app-muted max-w-sm">{t('roomUtility.emptyHint')}</p>
      </div>
    )

  return (
    <ul className="motion-stagger flex flex-col gap-2 p-3">
      {rows.map((bill) => {
        const style = STAGE_STYLE[bill.stage]
        const Icon = style.icon
        const paid = bill.status === 'PAID'
        return (
          <li key={bill.id} className="border-app-border bg-surface rounded-xl border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-app font-semibold">
                  {t('roomUtility.periodRange', {
                    from: formatVnDate(bill.periodFrom, locale, false),
                    to: formatVnDate(bill.periodTo, locale),
                  })}
                </p>
                <p className="text-app-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Zap size={14} className="text-warning" aria-hidden="true" />
                    {number(bill.electricityKwh)} kWh
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets size={14} className="text-primary" aria-hidden="true" />
                    {number(bill.waterM3)} m³
                  </span>
                </p>
              </div>
              <span className={`status-badge ${style.tone} inline-flex items-center gap-1`}>
                <Icon size={13} aria-hidden="true" />
                {t(`roomUtility.stages.${bill.stage}`)}
              </span>
            </div>

            <div className="border-app-border mt-3 flex flex-wrap items-end justify-between gap-3 border-t pt-3">
              <div className="min-w-0">
                <p className="text-app text-lg leading-tight font-bold">
                  <AnimatedNumber value={bill.amount} format={money} />
                </p>
                {!paid && bill.memberCount > 1 && (
                  <p className="text-app-muted text-[12px]">
                    {t('roomUtility.sharePerMember')}: {money(bill.sharePerMember)}
                  </p>
                )}
              </div>
              <div className="text-right text-[12px]">
                {paid ? (
                  <p className="text-success font-medium">
                    {t('roomUtility.paidAt')}:{' '}
                    {bill.paidAt ? formatVnDateTime(bill.paidAt, locale) : '—'}
                  </p>
                ) : (
                  <>
                    <p className="text-app-muted">
                      {t('roomUtility.dueAt')}:{' '}
                      <span className="text-app font-medium">
                        {formatVnDateTime(bill.dueAt, locale)}
                      </span>
                    </p>
                    {bill.nextMilestone && (
                      <p className="text-app-muted">
                        {t(`roomUtility.milestones.${bill.nextMilestone.key}`)}:{' '}
                        {formatVnDateTime(bill.nextMilestone.at, locale)}
                      </p>
                    )}
                  </>
                )}
                {bill.serviceState !== 'NORMAL' && (
                  <span
                    className={`status-badge ${SERVICE_TONE[bill.serviceState]} mt-1 inline-block`}
                  >
                    {t(`roomUtility.serviceStates.${bill.serviceState}`)}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <button type="button" className={outline} onClick={() => onDetail(bill)}>
                {t('roomUtility.detail')}
              </button>
              {bill.cashProofs.length > 0 && (
                <button type="button" className={outline} onClick={() => onProofs(bill)}>
                  {t('roomUtility.viewProofs')}
                </button>
              )}
              {bill.canReport && (
                <button type="button" className={outline} onClick={() => onReport(bill)}>
                  {t('roomUtility.reportAction')}
                </button>
              )}
              {bill.canPay && (
                <button
                  type="button"
                  className="bg-primary text-on-primary focus-token rounded-lg px-3 py-1.5 font-semibold"
                  onClick={() => onPay(bill.id)}
                >
                  {t('roomUtility.payment')}
                </button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
