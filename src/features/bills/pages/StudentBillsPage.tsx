import { CircleDollarSign, Clock3, ReceiptText, WalletCards } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Pagination, PaymentModal } from '../../../common/components'
import type { Bill, BillStatus } from '../../../common/types'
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

      <section className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

      <div className="border-app-border bg-surface flex min-h-[490px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
        <div className="border-app-border flex gap-1 overflow-x-auto border-b px-3">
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

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[850px] border-collapse">
            <thead className="bg-surface-muted text-app-muted sticky top-0 z-10 text-left">
              <tr>
                {(
                  [
                    'index',
                    'id',
                    'billType',
                    'title',
                    'amount',
                    'status',
                    'date',
                    'actions',
                  ] as const
                ).map((key) => (
                  <th key={key} className="px-4 py-3 text-[13px] font-semibold">
                    {t(`bills.table.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((bill, index) => (
                <tr key={bill.id} className="border-app-border border-t">
                  <td data-column="index" className="text-app-muted px-4 py-3">
                    {(safePage - 1) * pageSize + index + 1}
                  </td>
                  <td className="text-app px-4 py-3 font-semibold">{bill.id}</td>
                  <td className="text-app px-4 py-3">{t(BILL_TYPE_LABEL_KEY[bill.billType])}</td>
                  <td className="text-app max-w-64 px-4 py-3">
                    <p className="font-medium">{bill.title}</p>
                    {bill.relatedAsset && (
                      <p className="text-app-muted mt-0.5">{bill.relatedAsset}</p>
                    )}
                  </td>
                  <td className="text-app px-4 py-3 font-semibold">
                    {formatCurrency(bill.amount)}
                  </td>
                  <td data-column="status" className="px-4 py-3">
                    <span className={`status-badge text-[13px] ${STATUS_STYLES[bill.status]}`}>
                      {t(`bills.status.${bill.status}`)}
                    </span>
                  </td>
                  <td className="text-app px-4 py-3">
                    {formatDate(bill.paidAt ?? bill.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {bill.status === 'pending' || bill.status === 'failed' ? (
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
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-app-muted px-4 py-12 text-center">
                    {t('bills.empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
