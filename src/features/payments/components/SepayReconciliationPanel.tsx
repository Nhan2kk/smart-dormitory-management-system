import { CheckCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, DataTable } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  DataTableColumn,
  DataTablePagination,
  DataTableServerSorting,
  ReconciliationStatus,
  SepayReconciliation,
} from '../../../common/types'
import { paymentApi } from '../api/payment.api'
import { moneyHeader } from '../../../common/utils/money'

const STATUS_CLASS: Record<ReconciliationStatus, string> = {
  MATCHED: 'soft-success',
  REVIEW_REQUIRED: 'soft-danger',
  RESOLVED: 'bg-surface-muted text-app-muted',
}

/** Tab Đối soát: giao dịch SePay thuộc hệ thống (khớp mã thanh toán do hệ thống sinh). */
export function SepayReconciliationPanel({
  rows,
  isLoading,
  pagination,
  sorting,
  money,
  dateTime,
  onResolved,
}: {
  rows: SepayReconciliation[]
  isLoading: boolean
  pagination: DataTablePagination
  sorting: DataTableServerSorting
  money: (value: number) => string
  dateTime: (value: string) => string
  onResolved: () => void
}) {
  const { t } = useTranslation()
  const [resolving, setResolving] = useState<SepayReconciliation | null>(null)
  const start = ((pagination.currentPage ?? 1) - 1) * (pagination.pageSize ?? 0)

  // Cột thao tác chỉ có nút "Xử lý" cho dòng cần xử lý; không có dòng nào thì bỏ hẳn cột.
  const hasReviewRows = rows.some((row) => row.status === 'REVIEW_REQUIRED')

  const columns: DataTableColumn<SepayReconciliation>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('paymentManagement.table.index'),
      align: 'center',
      render: (_row, index) => start + index + 1,
    },
    {
      key: 'transaction',
      sortKey: 'transaction',
      header: t('paymentManagement.reconciliation.table.transaction'),
      width: 150,
      mobileRole: 'subtitle',
      render: (row) => (
        <div>
          <p className="font-medium">#{row.id}</p>
          <p className="text-app-muted text-[12px]">
            {dateTime(row.transactionDate ?? row.receivedAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'student',
      header: t('paymentManagement.table.student'),
      width: 180,
      mobileRole: 'title',
      render: (row) => (
        <div>
          <p className="font-medium">{row.studentName ?? '—'}</p>
          <p className="text-app-muted text-[12px]">{row.studentCode ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'room',
      header: t('paymentManagement.table.room'),
      align: 'left',
      width: 100,
      render: (row) => (row.room ? `${row.room}${row.building ? ` · ${row.building}` : ''}` : '—'),
    },
    {
      key: 'paymentCode',
      sortKey: 'paymentCode',
      header: t('paymentManagement.reconciliation.table.paymentCode'),
      width: 140,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium">{row.paymentCode ?? '—'}</p>
          {row.title && <p className="text-app-muted line-clamp-2 text-[12px]">{row.title}</p>}
        </div>
      ),
    },
    {
      key: 'amount',
      sortKey: 'amount',
      header: moneyHeader(t('paymentManagement.reconciliation.table.amount')),
      align: 'right',
      width: 150,
      render: (row) => {
        const mismatch = row.expectedAmount !== null && row.expectedAmount !== row.transferAmount
        return (
          <div>
            <p className={`font-semibold ${mismatch ? 'text-danger' : ''}`}>
              {money(row.transferAmount)}
            </p>
            {row.expectedAmount !== null && (
              <p className="text-app-muted text-[12px]">
                {t('paymentManagement.reconciliation.table.expected', {
                  amount: money(row.expectedAmount),
                })}
              </p>
            )}
          </div>
        )
      },
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('paymentManagement.table.status'),
      align: 'center',
      width: 130,
      render: (row) => (
        <span className={`status-badge ${STATUS_CLASS[row.status]}`}>
          {t(`paymentManagement.reconciliation.status.${row.status}`)}
        </span>
      ),
    },
    {
      key: 'reason',
      sortKey: 'reason',
      header: t('paymentManagement.reconciliation.table.reason'),
      width: 220,
      render: (row) => {
        if (row.status === 'RESOLVED') {
          return (
            <div>
              <p>{row.resolutionNote}</p>
              <p className="text-app-muted text-[12px]">
                {row.resolvedBy}
                {row.resolvedAt ? ` · ${dateTime(row.resolvedAt)}` : ''}
              </p>
            </div>
          )
        }
        return row.reviewReason
          ? t(`paymentManagement.reconciliation.reasons.${row.reviewReason}`)
          : t('paymentManagement.reconciliation.reasons.MATCHED')
      },
    },
  ]
  if (hasReviewRows)
    columns.push({
      key: 'actions',
      header: '',
      align: 'center',
      width: 130,
      render: (row) =>
        row.status === 'REVIEW_REQUIRED' ? (
          <Button
            variant="secondary"
            className="whitespace-nowrap"
            onClick={() => setResolving(row)}
          >
            {t('paymentManagement.reconciliation.resolve')}
          </Button>
        ) : null,
    })

  return (
    <>
      <DataTable
        tableId="payments.reconciliation"
        rows={rows}
        columns={columns}
        getRowKey={(row) => String(row.id)}
        isLoading={isLoading}
        emptyContent={t('paymentManagement.reconciliation.empty')}
        pagination={pagination}
        features={{ sorting: { enabled: true, mode: 'server', ...sorting } }}
      />
      {resolving && (
        <ResolveDialog
          row={resolving}
          money={money}
          onClose={() => setResolving(null)}
          onResolved={() => {
            setResolving(null)
            onResolved()
          }}
        />
      )}
    </>
  )
}

function ResolveDialog({
  row,
  money,
  onClose,
  onResolved,
}: {
  row: SepayReconciliation
  money: (value: number) => string
  onClose: () => void
  onResolved: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, saving])

  const submit = async () => {
    setSaving(true)
    try {
      await paymentApi.resolveReconciliation(row.id, note.trim())
      notify(t('paymentManagement.reconciliation.resolved'), 'success')
      onResolved()
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center mobile-overlay p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !saving) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="reconciliation-resolve-title"
        className="border-app-border bg-surface w-full max-w-[460px] rounded-xl border shadow-xl"
      >
        <header className="border-app-border flex items-center justify-between gap-3 border-b px-5 py-4">
          <h2 id="reconciliation-resolve-title" className="text-app text-[17px] font-semibold">
            {t('paymentManagement.reconciliation.resolveTitle', { id: row.id })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-primary interactive-muted rounded-lg p-1.5"
          >
            <X size={18} />
          </button>
        </header>
        <div className="space-y-3 p-5 text-[13px]">
          <dl className="bg-surface-muted grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg p-3">
            <dt className="text-app-muted">{t('paymentManagement.table.student')}</dt>
            <dd className="text-right font-medium">{row.studentName ?? '—'}</dd>
            <dt className="text-app-muted">
              {t('paymentManagement.reconciliation.table.paymentCode')}
            </dt>
            <dd className="text-right font-medium">{row.paymentCode ?? '—'}</dd>
            <dt className="text-app-muted">{t('paymentManagement.reconciliation.table.amount')}</dt>
            <dd className="text-right font-medium">{money(row.transferAmount)}</dd>
            <dt className="text-app-muted">{t('paymentManagement.reconciliation.table.reason')}</dt>
            <dd className="text-danger text-right font-medium">
              {row.reviewReason
                ? t(`paymentManagement.reconciliation.reasons.${row.reviewReason}`)
                : '—'}
            </dd>
          </dl>
          <label className="block">
            <span className="text-app font-medium">
              {t('paymentManagement.reconciliation.noteLabel')}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              placeholder={t('paymentManagement.reconciliation.notePlaceholder')}
              className="border-app-border bg-surface text-app mt-1.5 w-full rounded-lg border px-3 py-2 outline-none focus:border-[var(--color-primary)]"
            />
          </label>
        </div>
        <footer className="border-app-border flex justify-end gap-2 border-t px-5 py-3">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void submit()} disabled={saving || !note.trim()}>
            <span className="flex items-center gap-2">
              <CheckCheck size={15} />
              {t('paymentManagement.reconciliation.resolve')}
            </span>
          </Button>
        </footer>
      </section>
    </div>
  )
}
