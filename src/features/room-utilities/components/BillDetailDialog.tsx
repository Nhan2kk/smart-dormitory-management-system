import { FileText, PlugZap, ShieldAlert, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { AnimatedNumber, Button } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type { RoomUtilityBill } from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import {
  REPORT_TONE,
  SERVICE_TONE,
  STAGE_STYLE,
  formatMoney,
  formatVnDateTime,
} from '../utils/bill-stage'
import { BillTimeline } from './BillTimeline'
import { DialogShell } from './RoomUtilityDialogs'

/**
 * Chi tiết một hóa đơn cho cả sinh viên và BQL: giai đoạn và giải thích, ai được đóng lúc này, số
 * tiền mỗi người (tham khảo), dòng thời gian các mốc, người bị ghi lỗi, trạng thái điện nước, báo cáo
 * của chính người xem (rút được khi chờ xét).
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

  return (
    <DialogShell
      title={t('roomUtility.detailTitle', { room: bill.roomCode })}
      icon={<FileText size={18} />}
      onClose={onClose}
    >
      {/* Giai đoạn hiện tại và giải thích bằng lời */}
      <div className={`${style.tone} flex items-start gap-2 rounded-lg p-3`}>
        <StageIcon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            {t(`roomUtility.stages.${bill.stage}`)}
            {bill.overdueDays > 0 &&
              ` · ${t('roomUtility.overdueBy', { count: bill.overdueDays })}`}
          </p>
          <p>{t(`roomUtility.stageHints.${bill.stage}`)}</p>
        </div>
      </div>

      {/* Tóm tắt hóa đơn */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        <dt className="text-app-muted">{t('roomUtility.period')}</dt>
        <dd className="text-app">
          {date(bill.periodFrom)} – {date(bill.periodTo)}
        </dd>
        <dt className="text-app-muted">{t('roomUtility.amount')}</dt>
        <dd className="text-app font-semibold">
          <AnimatedNumber value={bill.amount} format={money} /> · {bill.electricityKwh} kWh ·{' '}
          {bill.waterM3} m³
        </dd>
        <dt className="text-app-muted">{t('roomUtility.dueAt')}</dt>
        <dd className="text-app">{date(bill.dueAt)}</dd>
        <dt className="text-app-muted">{t('roomUtility.representative')}</dt>
        <dd className="text-app">{bill.representativeName || '—'}</dd>
        {bill.paidAt && (
          <>
            <dt className="text-app-muted">{t('roomUtility.paidAt')}</dt>
            <dd className="text-app">
              {date(bill.paidAt)}
              {bill.paidByName ? ` · ${bill.paidByName}` : ''}
            </dd>
          </>
        )}
      </dl>

      {/* Chia tiền tham khảo và quyền thanh toán */}
      {bill.status !== 'PAID' && (
        <div className="border-app-border rounded-lg border p-3">
          <p className="text-app flex items-center gap-2 font-semibold">
            <Users size={16} aria-hidden="true" />
            {t('roomUtility.sharePerMember')}: {money(bill.sharePerMember)}
          </p>
          <p className="text-app-muted mt-1">
            {t('roomUtility.shareHint', { count: bill.memberCount })}
          </p>
          <p className="text-app mt-2">{t(`roomUtility.payableBy.${bill.payableBy}`)}</p>
        </div>
      )}

      {/* Dòng thời gian */}
      {bill.milestones.length > 0 && (
        <section>
          <h3 className="text-app mb-2 font-semibold">{t('roomUtility.milestonesTitle')}</h3>
          <BillTimeline bill={bill} animate={animate} />
        </section>
      )}

      {/* Người bị ghi lỗi */}
      {bill.violatedStudents.length > 0 && (
        <section className="soft-danger rounded-lg p-3">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert size={16} aria-hidden="true" />
            {t('roomUtility.violatedStudents')}
            {bill.violationTarget &&
              ` · ${t(`roomUtility.violationTargets.${bill.violationTarget}`)}`}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {bill.violatedStudents.map((s) => (
              <li key={s.id}>
                {s.name} — {t(`roomUtility.reasons.${s.reason}`)} (
                {t(`roomUtility.violationStatuses.${s.status}`)})
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Trạng thái điện nước */}
      {bill.serviceState !== 'NORMAL' && (
        <section className={`${SERVICE_TONE[bill.serviceState]} rounded-lg p-3`}>
          <p className="flex items-center gap-2 font-semibold">
            <PlugZap size={16} aria-hidden="true" />
            {t('roomUtility.serviceState')}: {t(`roomUtility.serviceStates.${bill.serviceState}`)}
          </p>
          <p className="mt-1">{t(`roomUtility.serviceHints.${bill.serviceState}`)}</p>
          {bill.serviceNote && <p className="mt-1 italic">{bill.serviceNote}</p>}
        </section>
      )}

      {/* Báo cáo của người xem */}
      {bill.myReport && (
        <section className="border-app-border rounded-lg border p-3">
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
        <p className="soft-warning rounded-lg p-3">{t('roomUtility.reportedAgainstMe')}</p>
      )}
    </DialogShell>
  )
}
