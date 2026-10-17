import { Banknote, Eye, Files, MessageSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { RoomUtilityBill, DataTableColumn } from '../../../common/types'
import { SERVICE_TONE, STAGE_STYLE, formatMoney, formatVnDateTime } from '../utils/bill-stage'

/**
 * Bảng hóa đơn điện nước phòng. Cột "Giai đoạn" và "Mốc tiếp theo" cho biết hóa đơn đang ở bước nào
 * và điều gì sẽ xảy ra tiếp theo, kèm ngày giờ cụ thể.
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
  /** Xem chi tiết: dòng thời gian, chia tiền, người bị ghi lỗi, dịch vụ. */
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
    { key: 'periodFrom', header: t('roomUtility.from'), render: (r) => date(r.periodFrom) },
    { key: 'periodTo', header: t('roomUtility.to'), render: (r) => date(r.periodTo) },
    {
      key: 'electricityKwh',
      header: t('roomUtility.electricity'),
      render: (r) => r.electricityKwh,
      exportType: 'number',
    },
    {
      key: 'waterM3',
      header: t('roomUtility.water'),
      render: (r) => r.waterM3,
      exportType: 'number',
    },
    {
      key: 'amount',
      header: t('roomUtility.amount'),
      render: (r) => (
        <span className="flex flex-col">
          {money(r.amount)}
          {r.status !== 'PAID' && r.memberCount > 1 && (
            <span className="text-app-muted text-[12px]">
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
            {r.violationTarget && (
              <span className="text-danger text-[12px]">
                {t(`roomUtility.violationTargets.${r.violationTarget}`)}
              </span>
            )}
          </span>
        )
      },
      exportValue: (r) => t(`roomUtility.stages.${r.stage}`),
    },
    {
      key: 'nextMilestone',
      header: t('roomUtility.nextMilestone'),
      render: (r) =>
        r.nextMilestone ? (
          <span className="flex flex-col">
            <span className="text-app font-medium">
              {t(`roomUtility.milestones.${r.nextMilestone.key}`)}
            </span>
            <span className="text-app-muted text-[12px]">{date(r.nextMilestone.at)}</span>
          </span>
        ) : (
          '—'
        ),
      exportValue: (r) =>
        r.nextMilestone
          ? `${t(`roomUtility.milestones.${r.nextMilestone.key}`)} ${date(r.nextMilestone.at)}`
          : '',
    },
    {
      key: 'overdueDays',
      header: t('roomUtility.overdueDays'),
      render: (r) =>
        r.overdueDays > 0 ? t('roomUtility.overdueDaysValue', { count: r.overdueDays }) : '—',
      exportValue: (r) => r.overdueDays,
      exportType: 'number',
    },
    {
      key: 'serviceState',
      header: t('roomUtility.serviceState'),
      render: (r) =>
        r.serviceState === 'NORMAL' ? (
          '—'
        ) : (
          <span className={`status-badge ${SERVICE_TONE[r.serviceState]}`}>
            {t(`roomUtility.serviceStates.${r.serviceState}`)}
          </span>
        ),
      exportValue: (r) => t(`roomUtility.serviceStates.${r.serviceState}`),
    },
    ...(!student
      ? [
          {
            key: 'reportCount',
            header: t('roomUtility.reportsColumn'),
            render: (r: RoomUtilityBill) =>
              r.reportCount ? (
                <span className="flex flex-col">
                  {r.reportCount}
                  {r.pendingReportCount > 0 && (
                    <span className="text-warning text-[12px]">
                      {t('roomUtility.pendingReports')}: {r.pendingReportCount}
                    </span>
                  )}
                </span>
              ) : (
                '—'
              ),
            exportValue: (r: RoomUtilityBill) => r.reportCount,
            exportType: 'number' as const,
          },
        ]
      : []),
    {
      key: 'paidAt',
      header: t('roomUtility.paidAt'),
      render: (r) => (r.paidAt ? date(r.paidAt) : '—'),
    },
    {
      key: 'paymentMethod',
      header: t('roomUtility.paymentMethod'),
      render: (r) =>
        r.paymentMethod ? (
          <span className="flex flex-col">
            {t(`roomUtility.methods.${r.paymentMethod}`)}
            {r.cashReceiptNo && (
              <span className="text-app-muted text-[12px]">
                {t('roomUtility.receipt', { no: r.cashReceiptNo })}
              </span>
            )}
          </span>
        ) : (
          '—'
        ),
      exportValue: (r) => (r.paymentMethod ? t(`roomUtility.methods.${r.paymentMethod}`) : ''),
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
