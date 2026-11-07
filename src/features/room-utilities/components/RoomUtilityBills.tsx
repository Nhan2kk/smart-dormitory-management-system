import { Banknote, Eye, Files, MessageSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { RoomUtilityBill, RoomUtilityCharge, DataTableColumn } from '../../../common/types'
import { STAGE_STYLE, formatMoney, formatVnDateTime } from '../utils/bill-stage'

/** Tiền điện hoặc tiền nước của hóa đơn (hóa đơn quyết toán 0 ₫ không có chi tiết). */
function chargeOf(bill: RoomUtilityBill, commodity: RoomUtilityCharge['commodity']) {
  return bill.charges?.find((c) => c.commodity === commodity)
}

/**
 * Bảng hóa đơn điện nước phòng: kỳ, số và tiền của điện, nước, tổng tiền, hạn thanh toán và trạng
 * thái (chưa thanh toán, quá hạn, đã thanh toán, thanh toán quá hạn).
 */
export function RoomUtilityBills({
  rows,
  isLoading = false,
  student = false,
  onPay,
  onReport,
  onCash,
  onReports,
  onProofs,
  onDetail,
}: {
  rows: RoomUtilityBill[]
  /** Đang tải: hiện dòng skeleton thay cho bảng trống. */
  isLoading?: boolean
  student?: boolean
  onPay?: (id: string) => void
  /** Sinh viên: gửi báo cáo tách trách nhiệm. */
  onReport?: (bill: RoomUtilityBill) => void
  /** BQL: thu tiền mặt tại văn phòng. */
  onCash?: (bill: RoomUtilityBill) => void
  /** BQL: xem và xét báo cáo của thành viên. */
  onReports?: (bill: RoomUtilityBill) => void
  /** Xem chứng từ thu tiền mặt. */
  onProofs?: (bill: RoomUtilityBill) => void
  /** Xem chi tiết: tiền từng bậc giá, dòng thời gian, chia tiền, thanh toán. */
  onDetail?: (bill: RoomUtilityBill) => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) => formatVnDateTime(v, i18n.language)
  const money = (v: number) => formatMoney(v, i18n.language)
  const button = 'border-app-border text-primary rounded border px-2.5 py-1.5 whitespace-nowrap'
  const columns: DataTableColumn<RoomUtilityBill>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    { key: 'roomCode', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'period',
      header: t('roomUtility.period'),
      render: (r) => (
        <span className="flex flex-col whitespace-nowrap">
          <span>{date(r.periodFrom)}</span>
          <span className="text-app-muted">– {date(r.periodTo)}</span>
        </span>
      ),
      exportValue: (r) => `${date(r.periodFrom)} – ${date(r.periodTo)}`,
    },
    {
      key: 'electricityKwh',
      header: t('roomUtility.electricity'),
      render: (r) => r.electricityKwh,
      exportType: 'number',
    },
    {
      key: 'electricityAmount',
      header: t('roomUtility.charges.ELECTRICITY'),
      render: (r) => {
        const charge = chargeOf(r, 'ELECTRICITY')
        return charge ? money(charge.amount) : '—'
      },
      exportValue: (r) => chargeOf(r, 'ELECTRICITY')?.amount ?? 0,
      exportType: 'number',
    },
    {
      key: 'waterM3',
      header: t('roomUtility.water'),
      render: (r) => r.waterM3,
      exportType: 'number',
    },
    {
      key: 'waterAmount',
      header: t('roomUtility.charges.WATER'),
      render: (r) => {
        const charge = chargeOf(r, 'WATER')
        return charge ? money(charge.amount) : '—'
      },
      exportValue: (r) => chargeOf(r, 'WATER')?.amount ?? 0,
      exportType: 'number',
    },
    {
      key: 'amount',
      header: t('roomUtility.amount'),
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-semibold">{money(r.amount)}</span>
          {r.status !== 'PAID' && r.memberCount > 1 && (
            <span className="text-app-muted text-[12px] whitespace-nowrap">
              {t('roomUtility.sharePerMember')}: {money(r.sharePerMember)}
            </span>
          )}
        </span>
      ),
      exportValue: (r) => r.amount,
      exportType: 'number',
    },
    { key: 'dueAt', header: t('roomUtility.dueAt'), render: (r) => date(r.dueAt) },
    {
      key: 'representativeName',
      header: t('roomUtility.representative'),
      render: (r) => r.representativeName || '—',
    },
    {
      key: 'stage',
      dataColumn: 'status',
      header: t('roomUtility.stage'),
      render: (r) => {
        const style = STAGE_STYLE[r.stage]
        const Icon = style.icon
        return (
          <span className="flex flex-col items-start gap-1">
            <span className={`status-badge ${style.tone} inline-flex items-center gap-1`}>
              <Icon size={13} aria-hidden="true" />
              {t(`roomUtility.stages.${r.stage}`)}
            </span>
            {r.stage === 'UNPAID' && r.overdueDays > 0 && (
              <span className="text-warning text-[12px] whitespace-nowrap">
                {t('roomUtility.lateUntil', { time: date(r.lateUntil) })}
              </span>
            )}
          </span>
        )
      },
      exportValue: (r) => t(`roomUtility.stages.${r.stage}`),
    },
    student
      ? {
          key: 'actions',
          dataColumn: 'actions',
          header: t('roomUtility.actions'),
          render: (r) => {
            const actions = student
              ? [
                  r.canPay && (
                    <button
                      key="pay"
                      className="bg-primary text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
                      onClick={() => onPay?.(r.id)}
                    >
                      {t('roomUtility.payment')}
                    </button>
                  ),
                  r.canReport && (
                    <button key="report" className={button} onClick={() => onReport?.(r)}>
                      {t('roomUtility.reportAction')}
                    </button>
                  ),
                ]
              : [
                  r.status !== 'PAID' && (
                    <button
                      key="cash"
                      className="bg-primary text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
                      onClick={() => onCash?.(r)}
                    >
                      {t('roomUtility.cashPay')}
                    </button>
                  ),
                  r.reportCount > 0 && (
                    <button key="reports" className={button} onClick={() => onReports?.(r)}>
                      {t('roomUtility.reportsColumn')} ({r.reportCount})
                    </button>
                  ),
                ]
            actions.push(
              <button key="detail" className={button} onClick={() => onDetail?.(r)}>
                {t('roomUtility.detail')}
              </button>,
            )
            if (r.cashProofs.length)
              actions.push(
                <button key="proofs" className={button} onClick={() => onProofs?.(r)}>
                  {t('roomUtility.viewProofs')}
                </button>,
              )
            const visible = actions.filter(Boolean)
            return visible.length ? <span className="flex flex-wrap gap-2">{visible}</span> : '—'
          },
        }
      : createActionsColumn<RoomUtilityBill>({
          header: t('roomUtility.actions'),
          getActions: (bill) => [
            {
              key: 'detail',
              label: t('roomUtility.detail'),
              icon: Eye,
              onClick: () => onDetail?.(bill),
              hidden: !onDetail,
            },
            {
              key: 'cash',
              label: t('roomUtility.cashPay'),
              icon: Banknote,
              onClick: () => onCash?.(bill),
              hidden: bill.status === 'PAID' || !onCash,
            },
            {
              key: 'reports',
              label: `${t('roomUtility.reportsColumn')} (${bill.reportCount})`,
              icon: MessageSquare,
              onClick: () => onReports?.(bill),
              hidden: bill.reportCount === 0 || !onReports,
            },
            {
              key: 'proofs',
              label: t('roomUtility.viewProofs'),
              icon: Files,
              onClick: () => onProofs?.(bill),
              hidden: bill.cashProofs.length === 0 || !onProofs,
            },
          ],
        }),
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      isLoading={isLoading}
      loadingVariant="skeleton"
      tableId={student ? 'student.room-utility-bills' : 'payments.room-utility-bills'}
      emptyContent={t('roomUtility.empty')}
      reportExport={{ title: t('roomUtility.title') }}
    />
  )
}
