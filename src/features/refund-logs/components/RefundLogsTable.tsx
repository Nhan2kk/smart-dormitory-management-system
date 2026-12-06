import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { RefundLogItem } from '../api/refund-log.api'
import { formatRefundMoney, formatRefundTime, refundParts } from '../utils/refund-format'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

/** Bảng nhật ký hoàn tiền: mỗi dòng là một lần KTX chuyển tiền hoàn cho sinh viên. */
export function RefundLogsTable({
  rows,
  isLoading,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onDetail,
}: {
  rows: RefundLogItem[]
  isLoading: boolean
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onDetail: (item: RefundLogItem) => void
}) {
  const { t, i18n } = useTranslation()
  const money = (value: number | null) => formatRefundMoney(value, i18n.language)
  const columns: DataTableColumn<RefundLogItem>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    {
      key: 'refundCode',
      header: t('refundLogs.columns.code'),
      render: (r) => <span className="text-app font-semibold">{r.refundCode}</span>,
      exportValue: (r) => r.refundCode,
      mobileRole: 'title',
    },
    {
      key: 'refundedAt',
      header: t('refundLogs.columns.refundedAt'),
      align: 'center',
      render: (r) => formatRefundTime(r.refundedAt, i18n.language),
      sortValue: (r) => r.refundedAt,
    },
    {
      key: 'student',
      header: t('refundLogs.columns.student'),
      render: (r) => (
        <span className="flex flex-col">
          <span className="text-app font-medium">{r.studentName ?? '—'}</span>
          <span className="text-app-muted text-[12px]">{r.studentCode ?? r.studentId}</span>
        </span>
      ),
      exportValue: (r) => `${r.studentName ?? ''} (${r.studentCode ?? r.studentId})`,
      mobileRole: 'subtitle',
    },
    {
      key: 'source',
      header: t('refundLogs.columns.source'),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span
            className={`status-badge ${r.source === 'ROOM_CHECKOUT' ? 'soft-primary' : 'soft-secondary'}`}
          >
            {t(`refundLogs.sources.${r.source}`)}
          </span>
          <span className="text-app-muted text-[12px]">
            {t('refundLogs.room')} {r.roomCode ?? '—'}
            {r.targetRoomCode ? ` → ${r.targetRoomCode}` : ''}
          </span>
        </span>
      ),
      exportValue: (r) =>
        `${t(`refundLogs.sources.${r.source}`)} · ${r.roomCode ?? ''}${r.targetRoomCode ? ` → ${r.targetRoomCode}` : ''}`,
    },
    {
      key: 'parts',
      header: t('refundLogs.columns.parts'),
      minWidth: 220,
      render: (r) => (
        <span className="flex flex-col">
          {refundParts(r, t, money).map((p) => (
            <span key={p.label} className={p.deduct ? 'text-app-muted' : 'text-app'}>
              {p.label}: {p.value}
            </span>
          ))}
        </span>
      ),
      exportValue: (r) =>
        refundParts(r, t, money)
          .map((p) => `${p.label}: ${p.value}`)
          .join('; '),
    },
    {
      key: 'amount',
      header: moneyHeader(t('refundLogs.columns.amount')),
      align: 'right',
      render: (r) => <span className="text-app font-semibold">{formatAmount(r.amount)}</span>,
      exportValue: (r) => r.amount,
      exportType: 'number',
      sortValue: (r) => r.amount,
    },
    {
      key: 'account',
      header: t('refundLogs.columns.account'),
      render: (r) =>
        r.accountNumber ? (
          <span className="flex flex-col">
            <span className="text-app">
              {r.bankName ?? '—'} · {r.accountNumber}
            </span>
            <span className="text-app-muted text-[12px]">{r.accountHolder ?? ''}</span>
          </span>
        ) : (
          '—'
        ),
      exportValue: (r) =>
        r.accountNumber ? `${r.bankName ?? ''} ${r.accountNumber} ${r.accountHolder ?? ''}` : '',
    },
    {
      key: 'refundedBy',
      header: t('refundLogs.columns.refundedBy'),
      render: (r) => (
        <span className="flex flex-col">
          <span className="text-app">{r.refundedByName ?? r.refundedByUsername ?? '—'}</span>
          {r.refundedByName && r.refundedByUsername && (
            <span className="text-app-muted text-[12px]">{r.refundedByUsername}</span>
          )}
        </span>
      ),
      exportValue: (r) => r.refundedByName ?? r.refundedByUsername ?? '',
    },
    {
      key: 'proofCount',
      header: t('refundLogs.columns.proofs'),
      align: 'center',
      render: (r) => (r.proofCount ? t('refundLogs.proofCount', { count: r.proofCount }) : '—'),
      exportValue: (r) => r.proofCount,
      exportType: 'number',
    },
    {
      key: 'note',
      header: t('refundLogs.columns.note'),
      cellClassName: 'whitespace-normal',
      render: (r) => <span className="line-clamp-2">{r.note ?? '—'}</span>,
      exportValue: (r) => r.note ?? '',
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('refundLogs.columns.actions'),
      render: (r) => (
        <button
          className="border-app-border text-primary rounded border px-2.5 py-1.5 whitespace-nowrap"
          onClick={() => onDetail(r)}
        >
          {t('refundLogs.detail')}
        </button>
      ),
    },
  ]
  return (
    <DataTable
      tableId="refund-logs.list"
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      isLoading={isLoading}
      emptyContent={t('refundLogs.empty')}
      minWidth={1500}
      rowClassName="align-top"
      reportExport={{ title: t('refundLogs.title') }}
      pagination={{ currentPage, pageSize, onPageChange, onPageSizeChange }}
    />
  )
}
