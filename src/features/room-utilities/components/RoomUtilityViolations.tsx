import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomUtilityViolation } from '../../../common/types'
import { formatMoney, formatVnDateTime } from '../utils/bill-stage'

/**
 * Lỗi vi phạm nội quy tài chính do chậm đóng điện nước. Mỗi dòng là lỗi của MỘT sinh viên (hóa đơn
 * tính theo phòng nhưng lỗi ghi riêng từng người). BQL thu hồi được lỗi kèm lý do.
 */
export function RoomUtilityViolations({
  rows,
  student = false,
  onRevoke,
}: {
  rows: RoomUtilityViolation[]
  student?: boolean
  /** BQL: thu hồi một lỗi còn hiệu lực. */
  onRevoke?: (violation: RoomUtilityViolation) => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) => formatVnDateTime(v, i18n.language)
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
      key: 'status',
      header: t('roomUtility.violationStatus'),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span
            className={`status-badge ${r.status === 'ACTIVE' ? 'soft-danger' : 'soft-secondary'}`}
          >
            {t(`roomUtility.violationStatuses.${r.status}`)}
          </span>
          {r.revokeReason && (
            <span className="text-app-muted text-[12px]">
              {t('roomUtility.revokedInfo', {
                name: r.revokedByName ?? '',
                reason: r.revokeReason,
              })}
            </span>
          )}
        </span>
      ),
      exportValue: (r) => t(`roomUtility.violationStatuses.${r.status}`),
    },
    {
      key: 'amount',
      header: t('roomUtility.amount'),
      render: (r) => formatMoney(r.amount, i18n.language),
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
    ...(!student
      ? [
          {
            key: 'actions',
            dataColumn: 'actions',
            header: t('roomUtility.actions'),
            render: (r: RoomUtilityViolation) =>
              r.status === 'ACTIVE' ? (
                <button
                  className="border-app-border text-primary rounded border px-2.5 py-1.5 whitespace-nowrap"
                  onClick={() => onRevoke?.(r)}
                >
                  {t('roomUtility.revoke')}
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
      tableId={student ? 'student.room-utility-violations' : 'payments.room-utility-violations'}
      emptyContent={t('roomUtility.noViolations')}
      reportExport={{ title: t('roomUtility.violationsTitle') }}
    />
  )
}
