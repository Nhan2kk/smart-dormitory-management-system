import { CircleDollarSign, Clock3, ReceiptText, WalletCards } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DataTable, Pagination, PaymentModal } from '../../../common/components'
import type { Bill, BillStatus, DataTableColumn } from '../../../common/types'
import { getErrorMessage } from '../../../common/services/interceptor'
import { MOCK_STUDENT_PAYMENT_ACCOUNT } from '../../../mocks/student-debts.mock'
import { billApi } from '../api/bill.api'
import { useMyBills } from '../hooks/useMyBills'

type BillTab = 'all' | BillStatus

const STATUS_STYLES: Record<BillStatus, string> = {
  pending: 'soft-warning',
  paid: 'soft-success',
  failed: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
}

const BILL_TYPE_LABEL_KEY: Record<Bill['billType'], string> = {
  maintenanceCost: 'bills.type.maintenanceCost',
  checkoutSettlement: 'bills.type.checkoutSettlement',
  roomTransferSettlement: 'bills.type.roomTransferSettlement',
}

export function StudentBillsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { bills, reload } = useMyBills()
  const [tab, setTab] = useState<BillTab>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [payingBill, setPayingBill] = useState<Bill | null>(null)

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale).format(value) + ` ${t('studentDebts.currency')}`
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(
          new Date(value),
        )
      : '—'

  const totals = useMemo(() => {
    const sum = (predicate: (bill: Bill) => boolean) =>
      bills.filter(predicate).reduce((total, bill) => total + bill.amount, 0)
    return {
      outstanding: sum((bill) => bill.status === 'pending' || bill.status === 'failed'),
      pendingCount: bills.filter((bill) => bill.status === 'pending').length,
      paid: sum((bill) => bill.status === 'paid'),
      total: bills.length,
    }
  }, [bills])

  const filtered = useMemo(
    () => (tab === 'all' ? bills : bills.filter((bill) => bill.status === tab)),
    [bills, tab],
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const changeTab = (value: BillTab) => {
    setTab(value)
    setPage(1)
  }

  const handleConfirmPayment = async () => {
    if (!payingBill) return
    try {
      await billApi.pay(payingBill.id, 'bank_transfer')
      setPayingBill(null)
      await reload()
      notify(t('bills.messages.paid'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }

  // Card mobile: mã + trạng thái, nội dung, rồi số tiền cùng nút thanh toán ở hàng cuối.
  const renderCard = (bill: Bill, index: number) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-app min-w-0 truncate font-semibold">
          <span className="text-app-muted mr-1.5 font-normal">
            #{(safePage - 1) * pageSize + index + 1}
          </span>
          {bill.id}
        </p>
        <span className={`status-badge shrink-0 text-[13px] ${STATUS_STYLES[bill.status]}`}>
          {t(`bills.status.${bill.status}`)}
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-app line-clamp-2 font-medium leading-5">{bill.title}</p>
        <p className="text-app-muted mt-0.5 text-xs">
          {t(BILL_TYPE_LABEL_KEY[bill.billType])}
          {bill.relatedAsset ? ` · ${bill.relatedAsset}` : ''} ·{' '}
          {formatDate(bill.paidAt ?? bill.createdAt)}
        </p>
      </div>
      <div className="border-app-border flex items-center justify-between gap-2 border-t pt-2">
        <strong className="text-app text-base">{formatCurrency(bill.amount)}</strong>
        {(bill.status === 'pending' || bill.status === 'failed') && (
          <button
            type="button"
            onClick={() => setPayingBill(bill)}
            className="border-primary text-primary hover:bg-surface-muted inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold"
          >
            <WalletCards size={15} />
            {t('bills.pay')}
          </button>
        )}
      </div>
    </div>
  )

  const columns: DataTableColumn<Bill>[] = [
    {
      key: 'index',
      header: t('bills.table.index'),
      dataColumn: 'index',
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_bill, index) => (safePage - 1) * pageSize + index + 1,
    },
    {
      key: 'id',
      header: t('bills.table.id'),
      cellClassName: 'text-app font-semibold',
      render: (bill) => bill.id,
    },
    {
      key: 'billType',
      header: t('bills.table.billType'),
      cellClassName: 'text-app',
      render: (bill) => t(BILL_TYPE_LABEL_KEY[bill.billType]),
    },
    {
      key: 'title',
      header: t('bills.table.title'),
      cellClassName: 'text-app max-w-64',
      render: (bill) => (
        <>
          <p className="font-medium">{bill.title}</p>
          {bill.relatedAsset && <p className="text-app-muted mt-0.5">{bill.relatedAsset}</p>}
        </>
      ),
    },
    {
      key: 'amount',
      header: t('bills.table.amount'),
      cellClassName: 'text-app font-semibold',
      render: (bill) => formatCurrency(bill.amount),
    },
    {
      key: 'status',
      header: t('bills.table.status'),
      dataColumn: 'status',
      align: 'center',
      render: (bill) => (
        <span className={`status-badge text-[13px] ${STATUS_STYLES[bill.status]}`}>
          {t(`bills.status.${bill.status}`)}
        </span>
      ),
    },
    {
      key: 'date',
      header: t('bills.table.date'),
      cellClassName: 'text-app',
      render: (bill) => formatDate(bill.paidAt ?? bill.createdAt),
    },
    {
      key: 'actions',
      header: t('bills.table.actions'),
      render: (bill) =>
        bill.status === 'pending' || bill.status === 'failed' ? (
          <button
            type="button"
            onClick={() => setPayingBill(bill)}
            className="border-primary text-primary hover:bg-surface-muted inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-semibold"
          >
            <WalletCards size={15} />
            {t('bills.pay')}
          </button>
        ) : (
          <span className="text-app-muted">{t(`bills.status.${bill.status}`)}</span>
        ),
    },
  ]

  const cards = [
    {
      key: 'outstanding',
      value: totals.outstanding,
      icon: WalletCards,
      style: 'soft-danger',
    },
    {
      key: 'pendingCount',
      value: totals.pendingCount,
      icon: Clock3,
      style: 'soft-warning',
      isCount: true,
    },
    { key: 'paid', value: totals.paid, icon: CircleDollarSign, style: 'soft-success' },
    { key: 'total', value: totals.total, icon: ReceiptText, style: 'soft-primary', isCount: true },
  ] as const

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      {payingBill && (
        <PaymentModal
          amount={payingBill.amount}
          description={payingBill.title}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          title={t('bills.paymentModalTitle', { id: payingBill.id })}
          onClose={() => setPayingBill(null)}
          onConfirm={() => void handleConfirmPayment()}
        />
      )}
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('bills.title')}</h1>
      </header>

      <section className="mb-1 grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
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
              <p className="text-app-muted">{t(`bills.cards.${card.key}`)}</p>
              <p className="text-app mt-0.5 text-sm font-semibold">
                {'isCount' in card && card.isCount ? card.value : formatCurrency(card.value)}
              </p>
            </div>
          </article>
        ))}
      </section>

      <div className="border-app-border bg-surface mt-3 flex min-h-[490px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <div className="border-app-border flex shrink-0 gap-1 overflow-x-auto border-b px-3">
          {(['all', 'pending', 'paid', 'failed', 'cancelled'] as BillTab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => changeTab(item)}
              className={`shrink-0 border-b-2 px-3 py-3 font-semibold transition ${tab === item ? 'border-primary text-primary' : 'border-transparent text-app-muted hover:text-app'}`}
            >
              {t(item === 'all' ? 'bills.tabs.all' : `bills.status.${item}`)}
            </button>
          ))}
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto p-2.5 md:p-0">
          <DataTable
            pagination={false}
            columnTools={false}
            columns={columns}
            rows={rows}
            getRowKey={(bill) => bill.id}
            minWidth={850}
            renderCard={renderCard}
            emptyContent={t('bills.empty')}
          />
        </div>
        <footer className="border-app-border border-t px-4 py-3">
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </footer>
      </div>
    </div>
  )
}
