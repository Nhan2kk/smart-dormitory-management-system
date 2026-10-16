import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { RoomUtilityBill, DataTableColumn } from '../../../common/types'
import { levelLabelKey } from '../utils/warning-level'

const LEVEL_STYLES = ['soft-success', 'soft-warning', 'soft-danger', 'soft-danger'] as const

export function RoomUtilityBills({
  rows,
  student = false,
  onPay,
  onReport,
  onCash,
  onReports,
  onProofs,
}: {
  rows: RoomUtilityBill[]
  student?: boolean
  onPay?: (id: string) => void
  /** Sinh viên: báo trưởng phòng đã thu tiền mà chưa đóng. */
  onReport?: (bill: RoomUtilityBill) => void
  /** BQL: thu tiền mặt tại văn phòng. */
  onCash?: (bill: RoomUtilityBill) => void
  /** BQL: xem báo cáo của thành viên. */
  onReports?: (bill: RoomUtilityBill) => void
  /** Xem chứng từ thu tiền mặt. */
  onProofs?: (bill: RoomUtilityBill) => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) =>
    new Date(v).toLocaleString(i18n.language, { timeZone: 'Asia/Ho_Chi_Minh' })
  const money = (v: number) => new Intl.NumberFormat(i18n.language).format(v) + ' ₫'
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
      render: (r) => money(r.amount),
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
      key: 'status',
      dataColumn: 'status',
      header: t('roomUtility.status'),
      render: (r) => (
        <span
          className={`status-badge ${r.status === 'PAID' ? 'soft-success' : r.status === 'OVERDUE' ? 'soft-danger' : 'soft-warning'}`}
        >
          {t(`roomUtility.statuses.${r.status}`)}
        </span>
      ),
      exportValue: (r) => t(`roomUtility.statuses.${r.status}`),
    },
    {
      key: 'warningLevel',
      header: t('roomUtility.warningLevel'),
      render: (r) =>
        r.status === 'PAID' && !r.violationRecordedAt ? (
          '—'
        ) : (
          <span className="flex flex-col items-start gap-1">
            <span className={`status-badge ${LEVEL_STYLES[r.warningLevel] ?? 'soft-warning'}`}>
              {t(levelLabelKey(r))}
            </span>
            {r.violationTarget && (
              <span className="text-danger text-[12px]">
                {t(`roomUtility.violationTargets.${r.violationTarget}`)}
              </span>
            )}
          </span>
        ),
      exportValue: (r) => t(levelLabelKey(r)),
    },
    {
      key: 'overdueDays',
      header: t('roomUtility.overdueDays'),
      render: (r) =>
        r.overdueDays > 0 ? t('roomUtility.overdueDaysValue', { count: r.overdueDays }) : '—',
      exportValue: (r) => r.overdueDays,
      exportType: 'number',
    },
    ...(!student
      ? [
          {
            key: 'reportCount',
            header: t('roomUtility.reportsColumn'),
            render: (r: RoomUtilityBill) => r.reportCount || '—',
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
    {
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
              r.reported && (
                <span key="reported" className="text-app-muted text-[12px]">
                  {t('roomUtility.reported')}
                </span>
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
        if (r.cashProofs.length)
          actions.push(
            <button key="proofs" className={button} onClick={() => onProofs?.(r)}>
              {t('roomUtility.viewProofs')}
            </button>,
          )
        const visible = actions.filter(Boolean)
        return visible.length ? <span className="flex flex-wrap gap-2">{visible}</span> : '—'
      },
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableId={student ? 'student.room-utility-bills' : 'payments.room-utility-bills'}
      emptyContent={t('roomUtility.empty')}
      reportExport={{ title: t('roomUtility.title') }}
    />
  )
}
