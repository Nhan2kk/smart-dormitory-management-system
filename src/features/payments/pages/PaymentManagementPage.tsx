import { Download, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import type {
  BillStatus,
  BillType,
  ChargeType,
  PaymentMethod,
  ManagedPaymentStatus,
  PaymentTab,
} from '../../../common/types'
import {
  MOCK_PAYMENT_INVOICES,
  MOCK_PAYMENT_TRANSACTIONS,
  MOCK_RECEIVABLES,
} from '../../../mocks/payment-management.mock'
import { useBillsAdmin } from '../../bills/hooks/useBillsAdmin'
import {
  BillsTable,
  InvoicesTable,
  ReceivablesTable,
  TransactionsTable,
} from '../components/PaymentTables'

export function PaymentManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<PaymentTab>('receivables')
  const [keyword, setKeyword] = useState('')
  const [building, setBuilding] = useState('all')
  const [status, setStatus] = useState<'all' | ManagedPaymentStatus>('all')
  const [chargeType, setChargeType] = useState<'all' | ChargeType>('all')
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [academicYear, setAcademicYear] = useState('2024-2025')
  const [semester, setSemester] = useState('2')
  const [dateFrom, setDateFrom] = useState('2025-06-01')
  const [dateTo, setDateTo] = useState('2025-06-30')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [billStatus, setBillStatus] = useState<'all' | BillStatus>('all')
  const [billType, setBillType] = useState<'all' | BillType>('all')
  const debouncedKeyword = useDebounce(keyword, 350)

  const {
    items: billItems,
    totalElements: billTotalElements,
    isLoading: isBillsLoading,
    error: billsError,
  } = useBillsAdmin({
    page: page - 1,
    size: pageSize,
    keyword: tab === 'bills' ? debouncedKeyword || undefined : undefined,
    status: billStatus === 'all' ? undefined : billStatus,
    billType: billType === 'all' ? undefined : billType,
  })

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const money = (value: number) => new Intl.NumberFormat(locale).format(value)
  const date = (value: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN').format(
      new Date(`${value}T00:00:00`),
    )
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value))

  const matchesCommon = (
    item: {
      studentCode: string
      studentName: string
      room: string
      building: string
      chargeType: ChargeType
    },
    extraSearchValue = '',
  ) => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return (
      (!search ||
        `${item.studentCode} ${item.studentName} ${item.room} ${extraSearchValue}`
          .toLocaleLowerCase(locale)
          .includes(search)) &&
      (building === 'all' || item.building === building) &&
      (chargeType === 'all' || item.chargeType === chargeType)
    )
  }

  const receivables = MOCK_RECEIVABLES.filter(
    (item) => matchesCommon(item) && (status === 'all' || item.status === status),
  )
  const transactions = MOCK_PAYMENT_TRANSACTIONS.filter(
    (item) =>
      matchesCommon(item, `${item.transactionCode} ${item.referenceCode}`) &&
      (method === 'all' || item.method === method) &&
      item.paidAt.slice(0, 10) >= dateFrom &&
      item.paidAt.slice(0, 10) <= dateTo,
  )
  const invoices = MOCK_PAYMENT_INVOICES.filter(
    (item) =>
      matchesCommon(item, item.invoiceCode) &&
      (status === 'all' || item.status === status) &&
      item.issuedAt >= dateFrom &&
      item.issuedAt <= dateTo,
  )

  const clientPagination = {
    currentPage: page,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange: setPageSize,
  }
  const handleAction = () => notify(t('paymentManagement.messages.action'), 'success')

  const resetFilters = () => {
    setKeyword('')
    setBuilding('all')
    setStatus('all')
    setChargeType('all')
    setMethod('all')
    setAcademicYear('2024-2025')
    setSemester('2')
    setDateFrom('2025-06-01')
    setDateTo('2025-06-30')
    setBillStatus('all')
    setBillType('all')
    setPage(1)
  }
  const changeTab = (value: PaymentTab) => {
    setTab(value)
    setSelectedIds([])
    resetFilters()
  }
  useEffect(() => {
    if (billsError && tab === 'bills') notify(billsError, 'error')
  }, [billsError, notify, tab])

  const summary = useMemo(() => {
    const count = (value: ManagedPaymentStatus) =>
      MOCK_RECEIVABLES.filter((item) => item.status === value).length
    return {
      total: MOCK_RECEIVABLES.length,
      paid: count('paid'),
      unpaid: count('unpaid'),
      overdue: count('overdue'),
    }
  }, [])

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('paymentManagement.title')}</h1>
      </header>

      <nav
        className="border-app-border flex shrink-0 gap-2 overflow-x-auto border-b"
        aria-label={t('paymentManagement.title')}
      >
        {(['receivables', 'transactions', 'invoices', 'bills'] as PaymentTab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => changeTab(item)}
            className={`${tab === item ? 'border-primary text-primary' : 'border-transparent text-app-muted'} shrink-0 border-b-2 px-4 py-2.5 font-semibold`}
          >
            {t(`paymentManagement.tabs.${item}`)}
          </button>
        ))}
      </nav>

      {tab === 'bills' ? (
        <section className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 md:grid-cols-2 xl:grid-cols-4">
          <FilterSelect
            label={t('paymentManagement.filters.status')}
            value={billStatus}
            onChange={(value) => {
              setBillStatus(value as 'all' | BillStatus)
              setPage(1)
            }}
            options={['all', 'pending', 'paid', 'failed', 'cancelled']}
            optionKey="bills.status"
          />
          <FilterSelect
            label={t('bills.table.billType')}
            value={billType}
            onChange={(value) => {
              setBillType(value as 'all' | BillType)
              setPage(1)
            }}
            options={['all', 'maintenanceCost', 'checkoutSettlement']}
            optionKey="bills.type"
          />
          <label className="border-app-border focus-group flex h-10 min-w-0 items-center rounded-lg border px-3 md:col-span-2">
            <Search size={16} className="text-app-muted shrink-0" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('paymentManagement.search.bills')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 outline-none"
            />
          </label>
        </section>
      ) : (
        <section className="border-app-border bg-surface grid shrink-0 gap-2 rounded-xl border p-3 md:grid-cols-2 xl:grid-cols-8">
          {tab === 'receivables' ? (
            <>
              <FilterSelect
                label={t('paymentManagement.filters.academicYear')}
                value={academicYear}
                onChange={setAcademicYear}
                options={['2024-2025', '2023-2024']}
                optionKey="paymentManagement.academicYears"
              />
              <FilterSelect
                label={t('paymentManagement.filters.semester')}
                value={semester}
                onChange={setSemester}
                options={['1', '2', '3']}
                optionKey="paymentManagement.semesters"
              />
            </>
          ) : (
            <DateRangeFilter
              dateFrom={dateFrom}
              dateTo={dateTo}
              onFromChange={(value) => {
                setDateFrom(value)
                setPage(1)
              }}
              onToChange={(value) => {
                setDateTo(value)
                setPage(1)
              }}
            />
          )}
          <FilterSelect
            label={t('paymentManagement.filters.building')}
            value={building}
            onChange={(value) => {
              setBuilding(value)
              setPage(1)
            }}
            options={['all', 'A', 'B', 'C', 'D']}
            optionKey="paymentManagement.buildings"
          />
          {tab === 'transactions' ? (
            <FilterSelect
              label={t('paymentManagement.filters.method')}
              value={method}
              onChange={(value) => {
                setMethod(value as 'all' | PaymentMethod)
                setPage(1)
              }}
              options={['all', 'vnpay', 'transfer', 'cash']}
              optionKey="paymentManagement.methods"
            />
          ) : (
            <FilterSelect
              label={t('paymentManagement.filters.status')}
              value={status}
              onChange={(value) => {
                setStatus(value as 'all' | ManagedPaymentStatus)
                setPage(1)
              }}
              options={['all', 'paid', 'unpaid', 'overdue']}
              optionKey="paymentManagement.status"
            />
          )}
          <FilterSelect
            label={t('paymentManagement.filters.chargeType')}
            value={chargeType}
            onChange={(value) => {
              setChargeType(value as 'all' | ChargeType)
              setPage(1)
            }}
            options={['all', 'dormitory', 'utilities', 'service']}
            optionKey="paymentManagement.chargeTypes"
          />
          <label className="border-app-border focus-group flex h-10 min-w-0 items-center self-end rounded-lg border px-3 xl:col-span-2">
            <Search size={16} className="text-app-muted shrink-0" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t(`paymentManagement.search.${tab}`)}
              className="text-app min-w-0 flex-1 bg-transparent px-2 outline-none"
            />
          </label>
          <Button variant="secondary" className="h-10 self-end" onClick={resetFilters}>
            <span className="flex items-center justify-center gap-2">
              <RotateCcw size={15} />
              {t('paymentManagement.actions.reset')}
            </span>
          </Button>
        </section>
      )}

      {tab === 'receivables' && (
        <section className="border-app-border bg-surface grid shrink-0 grid-cols-2 rounded-xl border sm:grid-cols-4">
          {(['total', 'paid', 'unpaid', 'overdue'] as const).map((item) => (
            <article key={item} className="border-app-border border-r p-3 last:border-r-0">
              <p className="text-app-muted">{t(`paymentManagement.summary.${item}`)}</p>
              <p
                className={`${item === 'paid' ? 'text-success' : item === 'unpaid' ? 'text-warning' : item === 'overdue' ? 'text-danger' : 'text-app'} mt-1 text-[22px] font-semibold`}
              >
                {summary[item]}
              </p>
            </article>
          ))}
        </section>
      )}

      <section className="border-app-border bg-surface flex min-h-[520px] shrink-0 flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:flex-1">
        <div className="border-app-border flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          {tab === 'receivables' &&
            (['all', 'paid', 'unpaid', 'overdue'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setStatus(item)
                  setPage(1)
                }}
                className={`${status === item ? 'border-primary text-primary soft-primary' : 'border-app-border text-app-muted'} rounded-lg border px-3 py-2 font-medium`}
              >
                {t(`paymentManagement.status.${item}`)} (
                {item === 'all' ? summary.total : summary[item]})
              </button>
            ))}
          {tab !== 'bills' && (
            <PermissionGate permission={PERMISSIONS.BILL_MANAGE}>
              <Button
                variant="secondary"
                className="ml-auto"
                onClick={() => notify(t('paymentManagement.messages.exported'), 'success')}
              >
                <span className="flex items-center gap-2">
                  <Download size={15} />
                  {t('paymentManagement.actions.export')}
                </span>
              </Button>
            </PermissionGate>
          )}
        </div>

        {tab === 'receivables' && (
          <ReceivablesTable
            rows={receivables}
            pagination={clientPagination}
            selectedIds={selectedIds}
            onSelectedIdsChange={setSelectedIds}
            money={money}
            date={date}
            onAction={handleAction}
          />
        )}
        {tab === 'transactions' && (
          <TransactionsTable
            rows={transactions}
            pagination={clientPagination}
            money={money}
            dateTime={dateTime}
            onAction={handleAction}
          />
        )}
        {tab === 'invoices' && (
          <InvoicesTable
            rows={invoices}
            pagination={clientPagination}
            selectedIds={selectedIds}
            onSelectedIdsChange={setSelectedIds}
            money={money}
            date={date}
            onAction={handleAction}
          />
        )}
        {tab === 'bills' && (
          <BillsTable
            rows={billItems}
            isLoading={isBillsLoading}
            pagination={{ ...clientPagination, totalItems: billTotalElements }}
            money={money}
            dateTime={dateTime}
          />
        )}
      </section>
    </div>
  )
}

function FilterSelect({
  label,
  value,
  options,
  optionKey,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  optionKey: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label>
      <span className="text-app-muted mb-1 block">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="form-input h-10 py-0"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {optionKey === 'paymentManagement.buildings' && option !== 'all'
              ? t('paymentManagement.buildings.named', { name: option })
              : t(`${optionKey}.${option}`)}
          </option>
        ))}
      </select>
    </label>
  )
}

function DateRangeFilter({
  dateFrom,
  dateTo,
  onFromChange,
  onToChange,
}: {
  dateFrom: string
  dateTo: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label className="xl:col-span-2">
      <span className="text-app-muted mb-1 block">{t('paymentManagement.filters.time')}</span>
      <span className="flex items-center gap-1">
        <input
          type="date"
          value={dateFrom}
          onChange={(event) => onFromChange(event.target.value)}
          className="form-input h-10 min-w-0 py-0"
        />
        <span className="text-app-muted">–</span>
        <input
          type="date"
          value={dateTo}
          onChange={(event) => onToChange(event.target.value)}
          className="form-input h-10 min-w-0 py-0"
        />
      </span>
    </label>
  )
}
