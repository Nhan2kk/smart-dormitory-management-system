import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { RoomUtilityBill, DataTableColumn } from '../../../common/types'
export function RoomUtilityBills({
  rows,
  student = false,
  onPay,
}: {
  rows: RoomUtilityBill[]
  student?: boolean
  onPay?: (id: string) => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) =>
    new Date(v).toLocaleString(i18n.language, { timeZone: 'Asia/Ho_Chi_Minh' })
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
      render: (r) => new Intl.NumberFormat(i18n.language).format(r.amount) + ' ₫',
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
    },
    {
      key: 'paidAt',
      header: t('roomUtility.paidAt'),
      render: (r) => (r.paidAt ? date(r.paidAt) : '—'),
    },
    ...(student
      ? [
          {
            key: 'actions',
            dataColumn: 'actions',
            header: t('roomUtility.payment'),
            render: (r: RoomUtilityBill) =>
              r.canPay ? (
                <button
                  className="bg-primary text-on-primary rounded px-3 py-2"
                  onClick={() => onPay?.(r.id)}
                >
                  {t('roomUtility.payment')}
                </button>
              ) : (
                '—'
              ),
          },
        ]
      : []),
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
