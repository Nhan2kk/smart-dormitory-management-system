import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomUtilityViolation } from '../../../common/types'

/** Lỗi vi phạm nội quy tài chính do chậm đóng điện nước (BQL xuất danh sách gửi phòng CTSV). */
export function RoomUtilityViolations({
  rows,
  student = false,
}: {
  rows: RoomUtilityViolation[]
  student?: boolean
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) =>
    new Date(v).toLocaleString(i18n.language, { timeZone: 'Asia/Ho_Chi_Minh' })
  const columns: DataTableColumn<RoomUtilityViolation>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    ...(!student
      ? [
          {
            key: 'studentName',
            header: t('roomUtility.student'),
            render: (r: RoomUtilityViolation) => r.studentName,
          },
          {
            key: 'studentCode',
            header: t('roomUtility.studentCode'),
            render: (r: RoomUtilityViolation) => r.studentCode ?? '—',
          },
        ]
      : []),
    { key: 'roomCode', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'reason',
      header: t('roomUtility.reason'),
      render: (r) => (
        <span className="status-badge soft-danger">{t(`roomUtility.reasons.${r.reason}`)}</span>
      ),
      exportValue: (r) => t(`roomUtility.reasons.${r.reason}`),
    },
    {
      key: 'amount',
      header: t('roomUtility.amount'),
      render: (r) => new Intl.NumberFormat(i18n.language).format(r.amount) + ' ₫',
      exportValue: (r) => r.amount,
      exportType: 'number',
    },
    {
      key: 'overdueDays',
      header: t('roomUtility.overdueDays'),
      render: (r) => t('roomUtility.overdueDaysValue', { count: r.overdueDays }),
      exportValue: (r) => r.overdueDays,
      exportType: 'number',
    },
    { key: 'createdAt', header: t('roomUtility.recordedAt'), render: (r) => date(r.createdAt) },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableId={student ? 'student.room-utility-violations' : 'payments.room-utility-violations'}
      emptyContent={t('roomUtility.noViolations')}
      reportExport={{ title: t('roomUtility.violationsTitle') }}
    />
  )
}
