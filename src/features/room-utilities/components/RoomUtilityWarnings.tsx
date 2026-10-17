import { PlugZap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AnimatedNumber } from '../../../common/components'
import type { RoomUtilityBill } from '../../../common/types'
import { STAGE_STYLE, formatMoney, formatVnDateTime } from '../utils/bill-stage'

/**
 * Banner trên đầu trang điện nước của sinh viên cho các hóa đơn chưa đóng đã có cảnh báo: tên giai
 * đoạn, giải thích bằng lời, mốc tiếp theo kèm ngày giờ và hậu quả, trạng thái điện nước của phòng.
 */
export function RoomUtilityWarnings({
  bills,
  onReport,
  onPay,
  onDetail,
}: {
  bills: RoomUtilityBill[]
  onReport: (bill: RoomUtilityBill) => void
  onPay: (id: string) => void
  onDetail: (bill: RoomUtilityBill) => void
}) {
  const { t, i18n } = useTranslation()
  const warned = bills.filter(
    (bill) =>
      (bill.status !== 'PAID' && bill.stage !== 'IN_TERM') ||
      bill.serviceState === 'SUSPENDED' ||
      bill.serviceState === 'RESTORE_REQUIRED',
  )
  if (!warned.length) return null
  return (
    <div className="motion-stagger flex shrink-0 flex-col gap-2" role="alert">
      {warned.map((bill) => {
        const style = STAGE_STYLE[bill.stage]
        const Icon = style.icon
        const next = bill.nextMilestone
        const serviceBanner =
          bill.serviceState === 'SUSPENDED' || bill.serviceState === 'RESTORE_REQUIRED'
            ? t(`roomUtility.studentServiceBanner.${bill.serviceState}`)
            : null
        return (
          <div
            key={bill.id}
            className={`${style.tone} flex flex-wrap items-start justify-between gap-3 rounded-lg p-3 text-[13px]`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <p className="font-semibold">
                  {t('roomUtility.room')} {bill.roomCode} · {t(`roomUtility.stages.${bill.stage}`)}
                  {bill.overdueDays > 0 &&
                    ` · ${t('roomUtility.overdueBy', { count: bill.overdueDays })}`}
                </p>
                {bill.status !== 'PAID' && (
                  <p>
                    {t(`roomUtility.stageHints.${bill.stage}`)} {t('roomUtility.amount')}:{' '}
                    <strong>
                      <AnimatedNumber
                        value={bill.amount}
                        format={(v) => formatMoney(v, i18n.language)}
                      />
                    </strong>{' '}
                    ({t('roomUtility.sharePerMember')}:{' '}
                    {formatMoney(bill.sharePerMember, i18n.language)}).
                  </p>
                )}
                {next && (
                  <p>
                    <strong>{t('roomUtility.nextMilestone')}:</strong>{' '}
                    {t(`roomUtility.milestones.${next.key}`)} ·{' '}
                    {formatVnDateTime(next.at, i18n.language)} —{' '}
                    {next.key === 'GRACE_END' && bill.suspensionEnabled
                      ? t('roomUtility.milestoneConsequences.GRACE_END_SUSPENSION')
                      : t(`roomUtility.milestoneConsequences.${next.key}`)}
                  </p>
                )}
                {bill.reportedAgainstMe && bill.status !== 'PAID' && (
                  <p className="font-semibold">{t('roomUtility.reportedAgainstMe')}</p>
                )}
                {serviceBanner && (
                  <p className="flex items-center gap-1 font-semibold">
                    <PlugZap size={14} aria-hidden="true" />
                    {serviceBanner}
                  </p>
                )}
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
              <button
                className="bg-surface text-app rounded border px-3 py-1.5"
                onClick={() => onDetail(bill)}
              >
                {t('roomUtility.detail')}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
