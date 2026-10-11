import { AlertTriangle, CalendarClock, CircleDollarSign, WalletCards } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, DataTable } from '../../../common/components'
import { usePagedResource, useRemoteResource } from '../../../common/hooks/useRemoteResource'
import type { DataTableColumn, StudentDebt, StudentDebtGroup } from '../../../common/types'
import { RegistrationPaymentModal } from '../../dormitory-registration/components/RegistrationPaymentModal'
import { debtApi } from '../api/debt.api'
import { BillPaymentModal } from '../components/BillPaymentModal'

type DebtBadge = 'paid' | 'overdue' | 'dueSoon' | 'unpaid'

const BADGE_CLASS: Record<DebtBadge, string> = {
  paid: 'soft-success',
  overdue: 'soft-danger',
  dueSoon: 'soft-warning',
  unpaid: 'soft-primary',
}

const TABS: StudentDebtGroup[] = ['outstanding', 'overdue', 'dueSoon', 'paid', 'all']

const badgeOf = (debt: StudentDebt): DebtBadge =>
  debt.status === 'paid'
    ? 'paid'
    : debt.status === 'overdue'
      ? 'overdue'
      : debt.dueSoon
        ? 'dueSoon'
        : 'unpaid'

/**
 * Công nợ của sinh viên: phí đăng ký KTX đang chờ thanh toán và hoá đơn phát sinh, thanh toán bằng QR
 * SePay ngay trên trang; dữ liệu và tổng hợp lấy từ server.
 */
export function StudentBillsPage() {
  const { t, i18n } = useTranslation()
  const [group, setGroup] = useState<StudentDebtGroup>('outstanding')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [paying, setPaying] = useState<StudentDebt | null>(null)

  const query = { page: page - 1, size: pageSize, group }
  const debts = usePagedResource(JSON.stringify(query), true, () => debtApi.search(query))
  const summaryResource = useRemoteResource('student-debt-summary', true, () => debtApi.summary())
  const summary = summaryResource.data

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const money = (value: number) =>
    `${new Intl.NumberFormat(locale).format(value)} ${t('studentDebts.currency')}`
  const formatDate = (value: string, withTime = false) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'short',
      ...(withTime ? { timeStyle: 'short' as const } : {}),
    }).format(new Date(value))

  const changeGroup = (value: StudentDebtGroup) => {
    setGroup(value)
    setPage(1)
  }
  const reload = () => {
    debts.reload()
    summaryResource.reload()
  }

  const dueHint = (debt: StudentDebt) => {
    if (debt.status === 'paid' || debt.daysLeft === null) return null
    if (debt.daysLeft < 0) return t('studentDebts.due.overdue', { count: -debt.daysLeft })
    if (debt.daysLeft === 0) return t('studentDebts.due.today')
    return t('studentDebts.due.left', { count: debt.daysLeft })
  }

  const statusBadge = (debt: StudentDebt) => {
    const badge = badgeOf(debt)
    return (
      <span className={`status-badge shrink-0 text-[13px] ${BADGE_CLASS[badge]}`}>
        {t(`studentDebts.status.${badge}`)}
      </span>
    )
  }

  const action = (debt: StudentDebt, compact = false) => {
    if (debt.payable) {
      return (
        <Button
          className={`inline-flex items-center gap-1.5 whitespace-nowrap ${compact ? 'px-3 py-1.5' : ''}`}
          onClick={() => setPaying(debt)}
        >
          <WalletCards size={15} />
          {t('studentDebts.pay')}
        </Button>
      )
    }
    if (debt.status !== 'paid') {
      return <span className="text-app-muted">{t('studentDebts.holdExpired')}</span>
    }
    return null
  }

  const itemCell = (debt: StudentDebt) => (
    <div className="min-w-0">
      <p className="text-app line-clamp-2 font-medium leading-5">{debt.title}</p>
      <p className="text-app-muted mt-0.5 text-xs">
        {t(`studentDebts.chargeTypes.${debt.chargeType}`)} · {debt.code}
      </p>
    </div>
  )

  const dueCell = (debt: StudentDebt) => {
    const hint = dueHint(debt)
    return debt.dueDate ? (
      <div>
        <p className="text-app">{formatDate(debt.dueDate, debt.sourceType === 'REGISTRATION')}</p>
        {hint && (
          <p
            className={`mt-0.5 text-xs font-medium ${badgeOf(debt) === 'overdue' ? 'text-danger' : badgeOf(debt) === 'dueSoon' ? 'text-warning' : 'text-app-muted'}`}
          >
            {hint}
          </p>
        )}
      </div>
    ) : (
      <span className="text-app-muted">{t('studentDebts.due.none')}</span>
    )
  }

  const paidCell = (debt: StudentDebt) =>
    debt.paidAt ? (
      <div>
        <p className="text-app">{formatDate(debt.paidAt, true)}</p>
        {debt.method && (
          <p className="text-app-muted mt-0.5 text-xs">
            {t(`studentDebts.methods.${debt.method}`)}
            {debt.referenceCode ? ` · ${debt.referenceCode}` : ''}
          </p>
        )}
      </div>
    ) : (
      <span className="text-app-muted">—</span>
    )

  const rowNumber = (index: number) => (page - 1) * pageSize + index + 1

  const columns: DataTableColumn<StudentDebt>[] = [
    {
      key: 'index',
      header: t('studentDebts.table.index'),
      dataColumn: 'index',
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_debt, index) => rowNumber(index),
    },
    {
      key: 'item',
      header: t('studentDebts.table.item'),
      cellClassName: 'max-w-80',
      render: itemCell,
    },
    {
      key: 'amount',
      header: t('studentDebts.table.amount'),
      align: 'right',
      cellClassName: 'text-app font-semibold whitespace-nowrap',
      render: (debt) => money(debt.amount),
    },
    { key: 'dueDate', header: t('studentDebts.table.dueDate'), render: dueCell },
    {
      key: 'status',
      header: t('studentDebts.table.status'),
      dataColumn: 'status',
      align: 'center',
      render: statusBadge,
    },
    { key: 'paidAt', header: t('studentDebts.table.paidAt'), render: paidCell },
    {
      key: 'actions',
      header: t('studentDebts.table.actions'),
      align: 'center',
      render: (debt) => action(debt) ?? <span className="text-app-muted">—</span>,
    },
  ]

  // Thẻ trên điện thoại: khoản phí + trạng thái, hạn, rồi số tiền cùng nút thanh toán.
  const renderCard = (debt: StudentDebt) => (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        {itemCell(debt)}
        {statusBadge(debt)}
      </div>
      <div className="text-[13px]">{debt.status === 'paid' ? paidCell(debt) : dueCell(debt)}</div>
      <div className="border-app-border flex items-center justify-between gap-2 border-t pt-2">
        <strong className="text-app text-base">{money(debt.amount)}</strong>
        {action(debt, true)}
      </div>
    </div>
  )

  const year = new Date().getFullYear()
  const cards = [
    {
      key: 'outstanding',
      group: 'outstanding',
      amount: summary?.outstandingAmount ?? 0,
      count: summary?.outstandingCount ?? 0,
      icon: WalletCards,
      style: 'soft-primary',
    },
    {
      key: 'overdue',
      group: 'overdue',
      amount: summary?.overdueAmount ?? 0,
      count: summary?.overdueCount ?? 0,
      icon: AlertTriangle,
      style: 'soft-danger',
    },
    {
      key: 'dueSoon',
      group: 'dueSoon',
      amount: summary?.dueSoonAmount ?? 0,
      count: summary?.dueSoonCount ?? 0,
      icon: CalendarClock,
      style: 'soft-warning',
    },
    {
      key: 'paidThisYear',
      group: 'paid',
      amount: summary?.paidThisYearAmount ?? 0,
      count: null,
      icon: CircleDollarSign,
      style: 'soft-success',
    },
  ] as const

  const tabCount = (tab: StudentDebtGroup) =>
    summary
      ? {
          outstanding: summary.outstandingCount,
          overdue: summary.overdueCount,
          dueSoon: summary.dueSoonCount,
          paid: summary.paidCount,
          all: summary.outstandingCount + summary.paidCount,
        }[tab]
      : null

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      {paying?.sourceType === 'BILL' && (
        <BillPaymentModal
          billId={paying.id}
          title={paying.title}
          onClose={() => setPaying(null)}
          onPaid={reload}
        />
      )}
      {paying?.sourceType === 'REGISTRATION' && (
        <RegistrationPaymentModal
          registrationId={paying.id}
          onClose={() => setPaying(null)}
          onPaid={reload}
        />
      )}

      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('studentDebts.title')}</h1>
        <p className="text-app-muted mt-0.5">{t('studentDebts.subtitle')}</p>
      </header>

      {summary && summary.overdueCount > 0 && (
        <div className="soft-danger flex shrink-0 items-start gap-2 rounded-xl px-4 py-3">
          <AlertTriangle className="mt-0.5 shrink-0" size={16} />
          <p className="font-medium">
            {t('studentDebts.overdueAlert', {
              count: summary.overdueCount,
              amount: money(summary.overdueAmount),
            })}
          </p>
        </div>
      )}

      <section className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => changeGroup(card.group)}
            className={`border-app-border bg-surface flex items-center gap-3 rounded-xl border p-4 text-left shadow-sm transition hover:shadow-md ${group === card.group ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${card.style}`}
            >
              <card.icon size={22} />
            </span>
            <span className="min-w-0">
              <span className="text-app-muted block">
                {t(`studentDebts.cards.${card.key}`, { year })}
              </span>
              <span className="text-app mt-0.5 block text-base font-semibold">
                {money(card.amount)}
              </span>
              {card.count !== null && (
                <span className="text-app-muted block text-xs">
                  {t('studentDebts.cardCount', { count: card.count })}
                </span>
              )}
            </span>
          </button>
        ))}
      </section>

      <div className="border-app-border bg-surface flex min-h-[490px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <div className="border-app-border flex shrink-0 gap-1 overflow-x-auto border-b px-3">
          {TABS.map((tab) => {
            const count = tabCount(tab)
            return (
              <button
                key={tab}
                type="button"
                onClick={() => changeGroup(tab)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 font-semibold transition ${group === tab ? 'border-primary text-primary' : 'border-transparent text-app-muted hover:text-app'}`}
              >
                {t(`studentDebts.tabs.${tab}`)}
                {count !== null && count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[11px] ${tab === 'overdue' ? 'soft-danger' : 'bg-surface-muted text-app-muted'}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto p-2.5 md:p-0">
          <DataTable
            tableId="student.debts"
            columnTools={false}
            columns={columns}
            rows={debts.items}
            getRowKey={(debt) => `${debt.sourceType}-${debt.id}`}
            isLoading={debts.isLoading}
            minWidth={900}
            renderCard={renderCard}
            emptyContent={t('studentDebts.empty')}
            pagination={{
              currentPage: page,
              pageSize,
              totalItems: debts.totalElements,
              onPageChange: setPage,
              onPageSizeChange: (size: number) => {
                setPageSize(size)
                setPage(1)
              },
            }}
          />
        </div>
      </div>
    </div>
  )
}
