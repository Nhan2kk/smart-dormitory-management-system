import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  Eye,
  Info,
  ReceiptText,
  WalletCards,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { useAppStore } from '../../../app/store'
import type { StudentDebt, StudentDebtChargeType, StudentDebtStatus } from '../../../common/types'
import {
  MOCK_STUDENT_DEBTS,
  MOCK_STUDENT_PAYMENT_ACCOUNT,
  MOCK_STUDENT_TRANSACTIONS,
} from '../../../mocks/student-debts.mock'
import { PaymentModal } from '../../../common/components'

type DebtTab = 'all' | 'unpaid' | 'due' | 'paid' | 'overdue'

const PAGE_SIZE = 5

const STATUS_STYLES: Record<StudentDebtStatus, string> = {
  overdue: 'soft-danger',
  due: 'soft-warning',
  upcoming: 'bg-surface-muted text-app-muted',
  paid: 'soft-success',
}

const CHART_CLASSES = [
  'fill-danger bg-danger',
  'fill-warning bg-warning',
  'fill-secondary bg-secondary',
  'fill-success bg-success',
]

function matchesTab(debt: StudentDebt, tab: DebtTab) {
  if (tab === 'all') return true
  if (tab === 'unpaid') return debt.status !== 'paid'
  return debt.status === tab
}

export function StudentDebtsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<DebtTab>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StudentDebtStatus>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | StudentDebtChargeType>('all')
  const [periodFilter, setPeriodFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedDebt, setSelectedDebt] = useState<StudentDebt | null>(null)

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN').format(value) +
    ` ${t('studentDebts.currency')}`
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN').format(
      new Date(`${value}T00:00:00`),
    )
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value))
  const formatPeriod = (value: string) => {
    const [year, month] = value.split('-')
    return t('studentDebts.periodValue', { month, year })
  }

  const totals = useMemo(() => {
    const sum = (status: StudentDebtStatus) =>
      MOCK_STUDENT_DEBTS.filter((item) => item.status === status).reduce(
        (total, item) => total + item.amount,
        0,
      )
    return {
      overdue: sum('overdue'),
      due: sum('due'),
      upcoming: sum('upcoming'),
      paid: sum('paid'),
    }
  }, [])
  const currentDebt = totals.overdue + totals.due + totals.upcoming

  const filtered = useMemo(
    () =>
      MOCK_STUDENT_DEBTS.filter(
        (item) =>
          matchesTab(item, tab) &&
          (statusFilter === 'all' || item.status === statusFilter) &&
          (typeFilter === 'all' || item.chargeType === typeFilter) &&
          (!periodFilter || item.period === periodFilter),
      ),
    [periodFilter, statusFilter, tab, typeFilter],
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const chartData = [
    { key: 'overdue', value: totals.overdue },
    { key: 'due', value: totals.due },
    { key: 'upcoming', value: totals.upcoming },
    { key: 'paid', value: totals.paid },
  ]

  const updateFilter = (callback: () => void) => {
    callback()
    setPage(1)
  }

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      {selectedDebt && (
        <PaymentModal
          debt={selectedDebt}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          onClose={() => setSelectedDebt(null)}
          onConfirm={() => setSelectedDebt(null)}
        />
      )}
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('studentDebts.title')}</h1>
      </header>

      <section className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            key: 'current',
            value: currentDebt,
            hint: t('studentDebts.unpaidCount', { count: 2 }),
            icon: WalletCards,
            style: 'soft-danger',
          },
          {
            key: 'soon',
            value: totals.due,
            hint: t('studentDebts.itemCount', { count: 1 }),
            icon: CalendarDays,
            style: 'soft-warning',
          },
          {
            key: 'paidYear',
            value: totals.paid,
            hint: t('studentDebts.itemCount', { count: 4 }),
            icon: CircleDollarSign,
            style: 'bg-surface-muted text-primary',
          },
          {
            key: 'totalPaid',
            value: 8_400_000,
            hint: t('studentDebts.itemCount', { count: 6 }),
            icon: ReceiptText,
            style: 'soft-success',
          },
        ].map((card) => (
          <article
            key={card.key}
            className="border-app-border bg-surface flex items-center gap-3 rounded-xl border p-4 shadow-sm"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${card.style}`}
            >
              <card.icon size={22} />
            </span>
            <div className="min-w-0">
              <p className="text-app-muted">{t(`studentDebts.cards.${card.key}`)}</p>
              <p className="text-app mt-0.5 text-sm font-semibold">{formatCurrency(card.value)}</p>
              <p className="text-app-muted mt-0.5 text-[13px]">{card.hint}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid min-h-0 gap-3 xl:flex-1 xl:overflow-hidden xl:grid-cols-[minmax(0,1fr)_minmax(270px,300px)]">
        <section className="border-app-border bg-surface flex min-h-[490px] min-w-0 flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <div className="border-app-border flex gap-1 overflow-x-auto border-b px-3">
            {(['all', 'unpaid', 'due', 'paid', 'overdue'] as DebtTab[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => updateFilter(() => setTab(item))}
                className={`shrink-0 border-b-2 px-3 py-3 font-semibold transition ${tab === item ? 'border-primary text-primary' : 'border-transparent text-app-muted hover:text-app'}`}
              >
                {t(`studentDebts.tabs.${item}`)}
              </button>
            ))}
          </div>

          <div className="border-app-border grid gap-2 border-b p-3 sm:grid-cols-3">
            <label className="relative">
              <span className="sr-only">{t('studentDebts.filters.period')}</span>
              <input
                type="month"
                value={periodFilter}
                onChange={(event) => updateFilter(() => setPeriodFilter(event.target.value))}
                className="border-app-border bg-surface text-app h-10 w-full rounded-lg border px-3 outline-none focus:border-primary"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(event) =>
                updateFilter(() => setStatusFilter(event.target.value as 'all' | StudentDebtStatus))
              }
              className="border-app-border bg-surface text-app h-10 rounded-lg border px-3 outline-none focus:border-primary"
              aria-label={t('studentDebts.filters.status')}
            >
              <option value="all">{t('studentDebts.filters.allStatuses')}</option>
              {(['overdue', 'due', 'upcoming', 'paid'] as StudentDebtStatus[]).map((status) => (
                <option key={status} value={status}>
                  {t(`studentDebts.status.${status}`)}
                </option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(event) =>
                updateFilter(() =>
                  setTypeFilter(event.target.value as 'all' | StudentDebtChargeType),
                )
              }
              className="border-app-border bg-surface text-app h-10 rounded-lg border px-3 outline-none focus:border-primary"
              aria-label={t('studentDebts.filters.chargeType')}
            >
              <option value="all">{t('studentDebts.filters.allTypes')}</option>
              {(['room', 'utilities', 'service'] as StudentDebtChargeType[]).map((type) => (
                <option key={type} value={type}>
                  {t(`studentDebts.chargeType.${type}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[850px] border-collapse">
              <thead className="bg-surface-muted text-app-muted sticky top-0 z-10 text-left">
                <tr>
                  {(
                    [
                      'number',
                      'contract',
                      'type',
                      'amount',
                      'dueDate',
                      'status',
                      'actions',
                    ] as const
                  ).map((key) => (
                    <th key={key} className="px-4 py-3 text-[13px] font-semibold">
                      {t(`studentDebts.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((debt, index) => (
                  <tr key={debt.id} className="border-app-border border-t">
                    <td data-column="index" className="text-app-muted px-4 py-3">
                      {(safePage - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-app font-semibold">{debt.contractCode}</p>
                      <p className="text-app-muted mt-0.5 text-[13px]">{debt.room}</p>
                      <span className="bg-surface-muted text-primary mt-1 inline-flex rounded px-1.5 py-0.5 text-[13px]">
                        {formatPeriod(debt.period)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-app font-medium">
                        {t(`studentDebts.chargeType.${debt.chargeType}`)}
                      </p>
                      <p className="text-app-muted mt-0.5 text-[13px]">
                        {formatPeriod(debt.period)}
                      </p>
                    </td>
                    <td
                      className={`px-4 py-3 font-semibold ${debt.status === 'overdue' ? 'text-danger' : 'text-app'}`}
                    >
                      {formatCurrency(debt.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-app font-medium">{formatDate(debt.dueDate)}</p>
                      {debt.dueHint && (
                        <p
                          className={`mt-0.5 text-[13px] ${debt.status === 'overdue' ? 'text-danger' : 'text-warning'}`}
                        >
                          {t(`studentDebts.dueHint.${debt.status}`, { count: debt.dueHint })}
                        </p>
                      )}
                    </td>
                    <td data-column="status" className="px-4 py-3">
                      <span className={`status-badge text-[13px] ${STATUS_STYLES[debt.status]}`}>
                        {t(`studentDebts.status.${debt.status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          debt.status === 'paid'
                            ? notify(t('studentDebts.receiptOpened'))
                            : setSelectedDebt(debt)
                        }
                        className="border-primary text-primary hover:bg-surface-muted inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-semibold"
                      >
                        {debt.status === 'paid' ? <Eye size={15} /> : <WalletCards size={15} />}
                        {t(
                          debt.status === 'paid' ? 'studentDebts.viewReceipt' : 'studentDebts.pay',
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-app-muted px-4 py-12 text-center">
                      {t('studentDebts.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <footer className="border-app-border flex items-center justify-between border-t px-4 py-3">
            <p className="text-app-muted">
              {t('studentDebts.showing', {
                start: filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0,
                end: Math.min(safePage * PAGE_SIZE, filtered.length),
                total: filtered.length,
              })}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={t('common.previousPage')}
                disabled={safePage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="border-app-border text-app-muted rounded-lg border p-2 disabled:opacity-40"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="bg-primary text-on-primary flex h-8 min-w-8 items-center justify-center rounded-lg font-semibold">
                {safePage}
              </span>
              <button
                type="button"
                aria-label={t('common.nextPage')}
                disabled={safePage === pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                className="border-app-border text-app-muted rounded-lg border p-2 disabled:opacity-40"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </footer>
        </section>

        <aside className="flex min-w-0 flex-col gap-3 xl:min-h-0 xl:overflow-hidden">
          <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
            <h2 className="text-app text-sm font-semibold">{t('studentDebts.overview')}</h2>
            <div className="mt-3 grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3">
              <div className="relative h-28 w-28">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="key"
                      innerRadius={38}
                      outerRadius={53}
                      stroke="none"
                    >
                      {chartData.map((item, index) => (
                        <Cell key={item.key} className={CHART_CLASSES[index].split(' ')[0]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  <strong className="text-app whitespace-nowrap text-[13px] leading-none font-semibold">
                    {formatCurrency(currentDebt)}
                  </strong>
                  <span className="text-app-muted mt-1 whitespace-nowrap text-[13px] leading-none">
                    {t('studentDebts.currentTotal')}
                  </span>
                </div>
              </div>
              <div className="min-w-0 space-y-2">
                {chartData.map((item, index) => (
                  <div key={item.key} className="flex items-start gap-2">
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${CHART_CLASSES[index].split(' ')[1]}`}
                    />
                    <div className="min-w-0">
                      <p className="text-app-muted truncate text-[13px] leading-4">
                        {t(`studentDebts.status.${item.key}`)}
                      </p>
                      <p className="text-app whitespace-nowrap text-[13px] leading-4 font-semibold">
                        {formatCurrency(item.value)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
            <h2 className="text-app text-sm font-semibold">{t('studentDebts.currentDetails')}</h2>
            <dl className="mt-2 space-y-1.5">
              {[
                ['currentTotal', currentDebt, 'text-danger'],
                ['overdue', totals.overdue, 'text-danger'],
                ['due', totals.due, 'text-warning'],
                ['upcoming', totals.upcoming, 'text-primary'],
              ].map(([key, value, color]) => (
                <div key={String(key)} className="flex items-center justify-between gap-3">
                  <dt className="text-app-muted">{t(`studentDebts.${key}`)}</dt>
                  <dd className={`font-semibold ${color}`}>{formatCurrency(Number(value))}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="border-app-border bg-surface-muted shrink-0 rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <Info className="text-primary shrink-0" size={18} />
              <h2 className="text-app text-sm font-semibold">{t('studentDebts.notice.title')}</h2>
            </div>
            <ul className="text-app-muted mt-2 list-disc pl-5 text-[13px] leading-4">
              <li>{t('studentDebts.notice.payOnTime')}</li>
            </ul>
          </section>
        </aside>
      </div>

      <section className="border-app-border bg-surface shrink-0 overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-app text-sm font-semibold">{t('studentDebts.transactionHistory')}</h2>
          <button type="button" className="text-primary font-semibold">
            {t('studentDebts.viewAllTransactions')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-surface-muted text-app-muted text-left text-[13px]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">{t('common.sequenceNumber')}</th>
                {(
                  [
                    'transactionDate',
                    'content',
                    'method',
                    'amount',
                    'transactionStatus',
                    'receipt',
                  ] as const
                ).map((key) => (
                  <th key={key} className="px-4 py-2.5 font-semibold">
                    {t(`studentDebts.table.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOCK_STUDENT_TRANSACTIONS.map((transaction, index) => (
                <tr key={transaction.id} className="border-app-border border-t">
                  <td data-column="index" className="text-app-muted px-4 py-2.5 text-center">
                    {index + 1}
                  </td>
                  <td className="text-app px-4 py-2.5">{formatDateTime(transaction.paidAt)}</td>
                  <td className="text-app px-4 py-2.5">
                    {t(`studentDebts.transactions.${transaction.description}`)}
                  </td>
                  <td className="text-app px-4 py-2.5">
                    {t(`studentDebts.transactions.${transaction.method}`)}
                  </td>
                  <td className="text-app px-4 py-2.5 font-medium">
                    {formatCurrency(transaction.amount)}
                  </td>
                  <td data-column="status" className="px-4 py-2.5">
                    <span className="soft-success status-badge text-[13px]">
                      {t('studentDebts.transactions.success')}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => notify(t('studentDebts.receiptDownloaded'))}
                      className="text-primary inline-flex items-center gap-1.5 font-medium"
                    >
                      <Download size={15} />
                      {transaction.receiptFile}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
