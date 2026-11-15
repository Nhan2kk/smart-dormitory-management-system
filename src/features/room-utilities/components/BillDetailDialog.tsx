import { Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { AnimatedNumber, Button } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type { RoomUtilityBill } from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import {
  REPORT_TONE,
  STAGE_STYLE,
  formatMoney,
  formatVnDateTime,
} from '../utils/bill-stage'
import { BillChargeBreakdown } from './BillChargeBreakdown'
import { BillTimeline } from './BillTimeline'
import { DialogShell } from './RoomUtilityDialogs'

/**
 * Chi tiết một hóa đơn cho cả sinh viên và BQL: trạng thái và giải thích, tiền điện/nước từng bậc,
 * số tiền mỗi người (tham khảo), dòng thời gian các mốc, báo cáo của chính người xem (rút được khi
 * chờ xét).
 */
export function BillDetailDialog({
  bill,
  onClose,
  onChanged,
  animate = false,
}: {
  bill: RoomUtilityBill
  onClose: () => void
  onChanged?: () => void
  /** Chỉ bật chuyển động ở giao diện sinh viên. */
  animate?: boolean
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [busy, setBusy] = useState(false)
  const style = STAGE_STYLE[bill.stage]
  const StageIcon = style.icon
  const date = (v: string) => formatVnDateTime(v, i18n.language)
  const money = (v: number) => formatMoney(v, i18n.language)

  const withdraw = async () => {
    if (!bill.myReport) return
    setBusy(true)
    try {
      await roomUtilityApi.withdrawReport(bill.myReport.id)
      notify(t('roomUtility.reportWithdrawn'), 'success')
      onChanged?.()
      onClose()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }

  const summary: { label: string; value: ReactNode; strong?: boolean }[] = [
    {
      label: t('roomUtility.period'),
      value: `${date(bill.periodFrom)} – ${date(bill.periodTo)}`,
    },
    {
      label: t('roomUtility.amount'),
      value: <AnimatedNumber value={bill.amount} format={money} />,
      strong: true,
    },
    { label: t('roomUtility.dueAt'), value: date(bill.dueAt) },
    { label: t('roomUtility.representative'), value: bill.representativeName || '—' },
    ...(bill.paidAt
      ? [
          {
            label: t('roomUtility.paidAt'),
            value: `${date(bill.paidAt)}${bill.paidByName ? ` · ${bill.paidByName}` : ''}`,
          },
        ]
      : []),
  ]
  const hasSide = bill.milestones.length > 0 || Boolean(bill.myReport) || bill.reportedAgainstMe

  return (
    <DialogShell
      title={t('roomUtility.detailTitle', { room: bill.roomCode })}
      onClose={onClose}
      size={hasSide ? 'xl' : 'lg'}
    >
      {/* Giai đoạn hiện tại và giải thích bằng lời */}
      <div className={`${style.tone} flex items-start gap-3 rounded-xl p-3.5`}>
        <span className="bg-surface/70 grid h-9 w-9 shrink-0 place-items-center rounded-lg">
          <StageIcon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">
            {t(`roomUtility.stages.${bill.stage}`)}
            {bill.overdueDays > 0 &&
              ` · ${t('roomUtility.overdueBy', { count: bill.overdueDays })}`}
          </p>
          <p className="text-[13px] opacity-90">
            {bill.stage === 'UNPAID' && bill.overdueDays > 0
              ? t('roomUtility.lateUntil', { time: date(bill.lateUntil) })
              : t(`roomUtility.stageHints.${bill.stage}`)}
          </p>
        </div>
      </div>

      <div className={hasSide ? 'grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : ''}>
        <div className="min-w-0 space-y-4">
          {/* Tóm tắt hóa đơn: các ô thông tin */}
          <dl className="grid gap-2 sm:grid-cols-2">
            {summary.map((item, index) => (
              <div
                key={item.label}
                className={`bg-surface-muted rounded-xl px-3 py-2.5 ${index === 0 ? 'sm:col-span-2' : ''}`}
              >
                <dt className="text-app-muted text-[13px]">{item.label}</dt>
                <dd
                  className={`text-app mt-0.5 ${item.strong ? 'text-primary text-lg font-semibold' : 'font-medium'}`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Tiền điện, tiền nước rồi tổng cộng */}
          {bill.charges?.length > 0 && (
            <BillChargeBreakdown charges={bill.charges} total={bill.amount} />
          )}

          {/* Chia tiền tham khảo và quyền thanh toán */}
          {bill.status !== 'PAID' && (
            <div className="border-app-border rounded-xl border p-3.5">
              <p className="text-app flex items-center gap-2 font-semibold">
                <Users size={16} aria-hidden="true" />
                {t('roomUtility.sharePerMember')}: {money(bill.sharePerMember)}
              </p>
              <p className="text-app-muted mt-1 text-[13px]">
                {t('roomUtility.shareHint', { count: bill.memberCount })}
              </p>
              <p className="text-app mt-2 text-[13px]">{t('roomUtility.anyMemberCanPay')}</p>
            </div>
          )}
        </div>

        {hasSide && (
          <div className="mt-5 min-w-0 space-y-4 lg:mt-0">
            {/* Dòng thời gian */}
            {bill.milestones.length > 0 && (
              <section className="border-app-border rounded-xl border p-4">
                <h3 className="text-app mb-3 font-semibold">{t('roomUtility.milestonesTitle')}</h3>
                <BillTimeline bill={bill} animate={animate} />
              </section>
            )}

            {/* Báo cáo của người xem */}
            {bill.myReport && (
              <section className="border-app-border rounded-xl border p-3.5">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-app font-semibold">{t('roomUtility.myReport')}:</span>
                  <span>{bill.myReport.accusedName}</span>
                  <span className={`status-badge ${REPORT_TONE[bill.myReport.status]}`}>
                    {t(`roomUtility.reportStatuses.${bill.myReport.status}`)}
                  </span>
                </p>
                <p className="text-app-muted mt-1 whitespace-pre-line">{bill.myReport.content}</p>
                {bill.myReport.reviewNote && (
                  <p className="text-app mt-1">
                    {t('roomUtility.reviewedBy', {
                      name: bill.myReport.reviewedByName ?? '',
                      note: bill.myReport.reviewNote,
                    })}
                  </p>
                )}
                {bill.myReport.status === 'PENDING' && (
                  <div className="mt-2 flex justify-end">
                    <Button variant="secondary" disabled={busy} onClick={() => void withdraw()}>
                      {t('roomUtility.withdrawReport')}
                    </Button>
                  </div>
                )}
              </section>
            )}
            {bill.reportedAgainstMe && bill.status !== 'PAID' && (
              <p className="soft-warning rounded-xl p-3">{t('roomUtility.reportedAgainstMe')}</p>
            )}
          </div>
        )}
      </div>
    </DialogShell>
  )
}
