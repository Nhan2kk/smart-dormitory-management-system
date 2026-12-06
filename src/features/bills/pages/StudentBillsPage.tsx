import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { TabButton } from '../../../common/components/Tabs'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  WalletCards,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AnimatedNumber,
  Button,
  PageSkeleton,
  Pagination,
  ResponsiveTable,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
import { usePagedResource, useRemoteResource } from '../../../common/hooks/useRemoteResource'
import type {
  DataTableColumn,
  DataTableSort,
  StudentDebt,
  StudentDebtGroup,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { RegistrationPaymentModal } from '../../dormitory-registration/components/RegistrationPaymentModal'
import { debtApi } from '../api/debt.api'
import { BillPaymentModal } from '../components/BillPaymentModal'
import { formatAmount, moneyHeader } from '../../../common/utils/money'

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
  const [sort, setSort] = useState<DataTableSort>(null)

  const query = { page: page - 1, size: pageSize, group, ...sortQuery(sort) }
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

  // Thẻ khoản phí: tên + trạng thái, hạn (hoặc ngày đã trả), rồi số tiền cùng nút thanh toán.
  const renderCard = (debt: StudentDebt) => (
    <div className="student-list-card block space-y-2">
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

  // Bảng công nợ (màn rộng); màn hẹp ResponsiveTable tự đổi sang thẻ `renderCard`.
  const columns: DataTableColumn<StudentDebt>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('studentDebts.table.index'),
      render: (_, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'item',
      header: t('studentDebts.table.item'),
      sortKey: 'item',
      align: 'left',
      minWidth: 260,
      cellClassName: 'whitespace-normal',
      render: itemCell,
    },
    {
      key: 'amount',
      header: moneyHeader(t('studentDebts.table.amount')),
      sortKey: 'amount',
      align: 'right',
      minWidth: 120,
      render: (debt) => (
        <strong className="text-app">{formatAmount(debt.amount, i18n.language)}</strong>
      ),
    },
    {
      key: 'dueDate',
      header: t('studentDebts.table.dueDate'),
      sortKey: 'dueDate',
      align: 'center',
      minWidth: 150,
      render: dueCell,
    },
    {
      key: 'paidAt',
      header: t('studentDebts.table.paidAt'),
      sortKey: 'paidAt',
      align: 'center',
      minWidth: 170,
      render: paidCell,
    },
    {
      key: 'status',
      dataColumn: 'status',
      header: t('studentDebts.table.status'),
      sortKey: 'status',
      minWidth: 130,
      render: statusBadge,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('studentDebts.table.actions'),
      minWidth: 130,
      render: (debt) => action(debt, true) ?? <span className="text-app-muted">—</span>,
    },
  ]

  const year = new Date().getFullYear()
  const cards = [
    {
      key: 'outstanding',
      group: 'outstanding',
      amount: summary?.outstandingAmount ?? 0,
      count: summary?.outstandingCount ?? 0,
      icon: WalletCards,
      tone: 'blue',
    },
    {
      key: 'overdue',
      group: 'overdue',
      amount: summary?.overdueAmount ?? 0,
      count: summary?.overdueCount ?? 0,
      icon: AlertTriangle,
      tone: 'red',
    },
    {
      key: 'dueSoon',
      group: 'dueSoon',
      amount: summary?.dueSoonAmount ?? 0,
      count: summary?.dueSoonCount ?? 0,
      icon: CalendarClock,
      tone: 'orange',
    },
    {
      key: 'paidThisYear',
      group: 'paid',
      amount: summary?.paidThisYearAmount ?? 0,
      count: null,
      icon: CircleDollarSign,
      tone: 'green',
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

  // Lần tải đầu: cả trang là khung chờ (tiêu đề, 4 thẻ số liệu, tab, bảng, phân trang).
  if (!summaryResource.settled || !debts.settled)
    return (
      <PageSkeleton className="flex min-h-full flex-col gap-3 text-[13px] md:h-full md:min-h-0 md:overflow-hidden">
        <SkeletonPageHeader title={t('studentDebts.title')} />
        <SkeletonStatCards count={4} />
        <SkeletonTablePanel tabs={5} columns={3} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] md:h-full md:min-h-0 md:overflow-hidden">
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
        <StudentSectionHeader itemId="debts" title={t('studentDebts.title')} />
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

      <StatCardGrid count={4} className="motion-stagger">
        {cards.map((card) => (
          <StatCard
            key={card.key}
            label={t(`studentDebts.cards.${card.key}`, { year })}
            value={<AnimatedNumber value={card.amount} format={money} />}
            loading={summaryResource.isLoading && !summary}
            icon={card.icon}
            tone={card.tone}
            active={group === card.group}
            onClick={() => changeGroup(group === card.group ? 'all' : card.group)}
            note={
              card.count !== null
                ? { text: t('studentDebts.cardCount', { count: card.count }) }
                : undefined
            }
          />
        ))}
      </StatCardGrid>

      <div className="border-app-border bg-surface flex min-h-[490px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border md:min-h-0">
        <div
          role="tablist"
          className="border-app-border flex shrink-0 overflow-x-auto border-b px-3"
        >
          {TABS.map((tab) => {
            const count = tabCount(tab)
            return (
              <TabButton
                key={tab}
                type="button"
                onClick={() => changeGroup(tab)}
                active={group === tab}
              >
                {t(`studentDebts.tabs.${tab}`)}
                {count !== null && count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[11px] ${tab === 'overdue' ? 'soft-danger' : 'bg-surface-muted text-app-muted'}`}
                  >
                    {count}
                  </span>
                )}
              </TabButton>
            )
          })}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-visible md:overflow-hidden">
          {debts.isLoading && debts.items.length === 0 ? (
            <SkeletonTablePanel tabs={0} columns={6} className="flex-1" />
          ) : debts.items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <span
                className={`${group === 'outstanding' ? 'soft-success' : 'soft-primary'} grid h-14 w-14 place-items-center rounded-2xl`}
              >
                {group === 'outstanding' ? <CheckCircle2 size={26} /> : <WalletCards size={26} />}
              </span>
              <p className="text-app mt-1 text-base font-semibold">
                {group === 'outstanding'
                  ? t('studentDebts.emptyOutstanding')
                  : t('studentDebts.empty')}
              </p>
              {group !== 'all' && (
                <button
                  type="button"
                  onClick={() => changeGroup('all')}
                  className="text-primary text-sm font-semibold underline underline-offset-4"
                >
                  {t('studentDebts.viewAll')}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="app-scrollbar min-h-0 flex-1 overflow-auto p-3 md:p-0">
                <ResponsiveTable
                  columns={columns}
                  rows={debts.items}
                  getRowKey={(debt) => `${debt.sourceType}-${debt.id}`}
                  minWidth={960}
                  renderCard={renderCard}
                  sorting={{
                    value: sort,
                    onChange: (next) => {
                      setSort(next)
                      setPage(1)
                    },
                  }}
                />
              </div>
              <div className="border-app-border shrink-0 border-t px-3 py-2.5">
                <Pagination
                  currentPage={page}
                  pageSize={pageSize}
                  totalItems={debts.totalElements}
                  onPageChange={setPage}
                  onPageSizeChange={(size: number) => {
                    setPageSize(size)
                    setPage(1)
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
