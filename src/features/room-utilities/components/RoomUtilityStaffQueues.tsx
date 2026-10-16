import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, RoomUtilityBill, RoomUtilityDiscipline } from '../../../common/types'
import { SERVICE_TONE, formatMoney, formatVnDateTime } from '../utils/bill-stage'

/** Thao tác dịch vụ BQL xác nhận sau khi làm ngoài thực tế. */
export type ServiceAction = 'suspend' | 'skip' | 'restore'

/**
 * Tab BQL "Tạm ngưng dịch vụ": các hóa đơn có trạng thái dịch vụ khác bình thường, kèm nút xác nhận
 * phù hợp với từng trạng thái.
 */
export function RoomUtilityServiceTable({
  rows,
  onAction,
  onDetail,
}: {
  rows: RoomUtilityBill[]
  onAction: (bill: RoomUtilityBill, action: ServiceAction) => void
  onDetail: (bill: RoomUtilityBill) => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string | null) => (v ? formatVnDateTime(v, i18n.language) : '—')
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
      key: 'serviceState',
      header: t('roomUtility.serviceState'),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span className={`status-badge ${SERVICE_TONE[r.serviceState]}`}>
            {t(`roomUtility.serviceStates.${r.serviceState}`)}
          </span>
          <span className="text-app-muted max-w-[320px] text-[12px]">
            {t(`roomUtility.serviceHints.${r.serviceState}`)}
          </span>
        </span>
      ),
      exportValue: (r) => t(`roomUtility.serviceStates.${r.serviceState}`),
    },
    {
      key: 'amount',
      header: t('roomUtility.amount'),
      render: (r) => formatMoney(r.amount, i18n.language),
    },
    { key: 'dueAt', header: t('roomUtility.dueAt'), render: (r) => date(r.dueAt) },
    {
      key: 'status',
      header: t('roomUtility.status'),
      render: (r) => t(`roomUtility.statuses.${r.status}`),
    },
    {
      key: 'suspensionProposedAt',
      header: t('roomUtility.serviceStates.SUSPENSION_PROPOSED'),
      render: (r) => date(r.suspensionProposedAt),
    },
    {
      key: 'serviceSuspendedAt',
      header: t('roomUtility.serviceStates.SUSPENDED'),
      render: (r) => date(r.serviceSuspendedAt),
    },
    {
      key: 'restoreRequestedAt',
      header: t('roomUtility.serviceStates.RESTORE_REQUIRED'),
      render: (r) => date(r.restoreRequestedAt),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('roomUtility.actions'),
      render: (r) => (
        <span className="flex flex-wrap gap-2">
          {r.serviceState === 'SUSPENSION_PROPOSED' && (
            <>
              <button
                className="bg-danger text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
                onClick={() => onAction(r, 'suspend')}
              >
                {t('roomUtility.serviceActions.suspend')}
              </button>
              <button className={button} onClick={() => onAction(r, 'skip')}>
                {t('roomUtility.serviceActions.skip')}
              </button>
            </>
          )}
          {r.serviceState === 'RESTORE_REQUIRED' && (
            <button
              className="bg-primary text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
              onClick={() => onAction(r, 'restore')}
            >
              {t('roomUtility.serviceActions.restore')}
            </button>
          )}
          <button className={button} onClick={() => onDetail(r)}>
            {t('roomUtility.detail')}
          </button>
        </span>
      ),
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableId="payments.room-utility-service"
      emptyContent={t('roomUtility.noServiceActions')}
    />
  )
}

/** Tab BQL "Đề nghị kỷ luật": theo phòng (quá hạn lâu) hoặc theo sinh viên (tái phạm). */
export function RoomUtilityDisciplines({
  rows,
  onHandle,
}: {
  rows: RoomUtilityDiscipline[]
  onHandle: (item: RoomUtilityDiscipline) => void
}) {
  const { t, i18n } = useTranslation()
  const columns: DataTableColumn<RoomUtilityDiscipline>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    { key: 'roomCode', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'target',
      header: t('roomUtility.disciplineTarget'),
      render: (r) =>
        r.studentId ? (
          <span className="flex flex-col">
            {r.studentName}
            {r.studentCode && <span className="text-app-muted text-[12px]">{r.studentCode}</span>}
          </span>
        ) : (
          t('roomUtility.wholeRoom')
        ),
      exportValue: (r) => r.studentName ?? t('roomUtility.wholeRoom'),
    },
    {
      key: 'reason',
      header: t('roomUtility.disciplineReason'),
      render: (r) => (
        <span className="status-badge soft-danger">
          {t(`roomUtility.disciplineReasons.${r.reason}`, { count: r.violationCount ?? 0 })}
        </span>
      ),
      exportValue: (r) =>
        t(`roomUtility.disciplineReasons.${r.reason}`, { count: r.violationCount ?? 0 }),
    },
    {
      key: 'createdAt',
      header: t('roomUtility.createdAt'),
      render: (r) => formatVnDateTime(r.createdAt, i18n.language),
    },
    {
      key: 'status',
      header: t('roomUtility.status'),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span className={`status-badge ${r.status === 'OPEN' ? 'soft-warning' : 'soft-success'}`}>
            {t(`roomUtility.disciplineStatuses.${r.status}`)}
          </span>
          {r.handledNote && (
            <span className="text-app-muted max-w-[320px] text-[12px]">
              {t('roomUtility.handledInfo', { name: r.handledByName ?? '', note: r.handledNote })}
            </span>
          )}
        </span>
      ),
      exportValue: (r) => t(`roomUtility.disciplineStatuses.${r.status}`),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('roomUtility.actions'),
      render: (r) =>
        r.status === 'OPEN' ? (
          <button
            className="bg-primary text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
            onClick={() => onHandle(r)}
          >
            {t('roomUtility.handle')}
          </button>
        ) : (
          '—'
        ),
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableId="payments.room-utility-disciplines"
      emptyContent={t('roomUtility.noDisciplines')}
    />
  )
}
