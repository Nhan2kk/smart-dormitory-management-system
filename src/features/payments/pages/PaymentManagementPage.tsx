import { AlertTriangle, CheckCircle2, Clock3, Download, ReceiptText } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Button,
  PermissionGate,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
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
import { SepayReconciliationPanel } from '../components/SepayReconciliationPanel'

type PaymentFilters = {
  billStatus: 'all' | BillStatus
  billType: 'all' | BillType
  academicYear: string
  semester: string
  dateFrom: string
  dateTo: string
  building: string
  method: 'all' | PaymentMethod
  status: 'all' | ManagedPaymentStatus
  chargeType: 'all' | ChargeType
}

const DEFAULT_PAYMENT_FILTERS: PaymentFilters = {
  billStatus: 'all',
  billType: 'all',
  academicYear: '2024-2025',
  semester: '2',
  dateFrom: '2025-06-01',
  dateTo: '2025-06-30',
  building: 'all',
  method: 'all',
  status: 'all',
  chargeType: 'all',
}

export function PaymentManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<PaymentTab>('receivables')
  const [showSepay, setShowSepay] = useState(false)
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

  const paymentFilters: PaymentFilters = {
    billStatus,
    billType,
    academicYear,
    semester,
    dateFrom,
    dateTo,
    building,
    method,
    status,
    chargeType,
  }
  const optionLabel = (optionKey: string, option: string) =>
    optionKey === 'paymentManagement.buildings' && option !== 'all'
      ? t('paymentManagement.buildings.named', { name: option })
      : t(`${optionKey}.${option}`)
  const selectOptions = (options: string[], optionKey: string) =>
    options.map((value) => ({ value, label: optionLabel(optionKey, value) }))
  // Chỉ hiện chip cho bộ lọc thuộc tab hiện tại và khác mặc định.
  const chipFields: Record<PaymentTab, Array<{ key: keyof PaymentFilters; optionKey?: string }>> = {
    bills: [
      { key: 'billStatus', optionKey: 'bills.status' },
      { key: 'billType', optionKey: 'bills.type' },
    ],
    receivables: [
      { key: 'academicYear', optionKey: 'paymentManagement.academicYears' },
      { key: 'semester', optionKey: 'paymentManagement.semesters' },
      { key: 'building', optionKey: 'paymentManagement.buildings' },
      { key: 'status', optionKey: 'paymentManagement.status' },
      { key: 'chargeType', optionKey: 'paymentManagement.chargeTypes' },
    ],
    transactions: [
      { key: 'dateFrom' },
      { key: 'dateTo' },
      { key: 'building', optionKey: 'paymentManagement.buildings' },
      { key: 'method', optionKey: 'paymentManagement.methods' },
      { key: 'chargeType', optionKey: 'paymentManagement.chargeTypes' },
    ],
    invoices: [
      { key: 'dateFrom' },
      { key: 'dateTo' },
      { key: 'building', optionKey: 'paymentManagement.buildings' },
      { key: 'status', optionKey: 'paymentManagement.status' },
      { key: 'chargeType', optionKey: 'paymentManagement.chargeTypes' },
    ],
  }
  const activeChips = chipFields[tab]
    .filter(({ key }) => paymentFilters[key] !== DEFAULT_PAYMENT_FILTERS[key])
    .map(({ key, optionKey }) => ({
      key,
      label: optionKey
        ? optionLabel(optionKey, paymentFilters[key])
        : `${t(key === 'dateFrom' ? 'searchToolbar.from' : 'searchToolbar.to')} ${paymentFilters[key]}`,
    }))

  const clientPagination = {
    currentPage: page,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange: setPageSize,
  }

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
      <header className="shrink-0 ">
        <h1 className="text-app text-[22px] font-semibold">{t('paymentManagement.title')}</h1>
        <button
          type="button"
          className="text-primary mt-2 font-semibold"
          onClick={() => setShowSepay(!showSepay)}
        >
          {showSepay ? 'Quay lại quản lý thanh toán' : 'Đối soát SePay'}
        </button>
      </header>

      {showSepay ? (
        <SepayReconciliationPanel />
      ) : (
        <>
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

          <section className="border-app-border my-2 bg-surface shrink-0 rounded-xl border p-3">
            <SearchToolbar<PaymentFilters>
              keyword={keyword}
              onSearch={(value) => {
                setKeyword(value)
                setPage(1)
              }}
              placeholder={t(`paymentManagement.search.${tab}`)}
              filters={paymentFilters}
              defaultFilters={DEFAULT_PAYMENT_FILTERS}
              onApply={(next) => {
                setBillStatus(next.billStatus)
                setBillType(next.billType)
                setAcademicYear(next.academicYear)
                setSemester(next.semester)
                setDateFrom(next.dateFrom)
                setDateTo(next.dateTo)
                setBuilding(next.building)
                setMethod(next.method)
                setStatus(next.status)
                setChargeType(next.chargeType)
                setPage(1)
              }}
              activeChips={activeChips}
              renderFields={(draft, setField) =>
                tab === 'bills' ? (
                  <>
                    <SearchSelect
                      label={t('paymentManagement.filters.status')}
                      value={draft.billStatus}
                      onChange={(value) => setField('billStatus', value as 'all' | BillStatus)}
                      options={selectOptions(
                        ['all', 'pending', 'paid', 'failed', 'cancelled'],
                        'bills.status',
                      )}
                    />
                    <SearchSelect
                      label={t('bills.table.billType')}
                      value={draft.billType}
                      onChange={(value) => setField('billType', value as 'all' | BillType)}
                      options={selectOptions(
                        ['all', 'maintenanceCost', 'checkoutSettlement'],
                        'bills.type',
                      )}
                    />
                  </>
                ) : (
                  <>
                    {tab === 'receivables' ? (
                      <>
                        <SearchSelect
                          label={t('paymentManagement.filters.academicYear')}
                          value={draft.academicYear}
                          onChange={(value) => setField('academicYear', value)}
                          options={selectOptions(
                            ['2024-2025', '2023-2024'],
                            'paymentManagement.academicYears',
                          )}
                        />
                        <SearchSelect
                          label={t('paymentManagement.filters.semester')}
                          value={draft.semester}
                          onChange={(value) => setField('semester', value)}
                          options={selectOptions(['1', '2', '3'], 'paymentManagement.semesters')}
                        />
                      </>
                    ) : (
                      <SearchDateRange
                        label={t('paymentManagement.filters.time')}
                        from={draft.dateFrom}
                        to={draft.dateTo}
                        onFromChange={(value) => setField('dateFrom', value)}
                        onToChange={(value) => setField('dateTo', value)}
                      />
                    )}
                    <SearchSelect
                      label={t('paymentManagement.filters.building')}
                      value={draft.building}
                      onChange={(value) => setField('building', value)}
                      options={selectOptions(
                        ['all', 'A', 'B', 'C', 'D'],
                        'paymentManagement.buildings',
                      )}
                    />
                    {tab === 'transactions' ? (
                      <SearchSelect
                        label={t('paymentManagement.filters.method')}
                        value={draft.method}
                        onChange={(value) => setField('method', value as 'all' | PaymentMethod)}
                        options={selectOptions(
                          ['all', 'vnpay', 'transfer', 'cash'],
                          'paymentManagement.methods',
                        )}
                      />
                    ) : (
                      <SearchSelect
                        label={t('paymentManagement.filters.status')}
                        value={draft.status}
                        onChange={(value) =>
                          setField('status', value as 'all' | ManagedPaymentStatus)
                        }
                        options={selectOptions(
                          ['all', 'paid', 'unpaid', 'overdue'],
                          'paymentManagement.status',
                        )}
                      />
                    )}
                    <SearchSelect
                      label={t('paymentManagement.filters.chargeType')}
                      value={draft.chargeType}
                      onChange={(value) => setField('chargeType', value as 'all' | ChargeType)}
                      options={selectOptions(
                        ['all', 'dormitory', 'utilities', 'service'],
                        'paymentManagement.chargeTypes',
                      )}
                    />
                  </>
                )
              }
            />
          </section>

          {tab === 'receivables' && (
            <StatCardGrid count={4}>
              {(
                [
                  { key: 'total', filter: 'all', tone: 'blue', icon: ReceiptText },
                  { key: 'paid', filter: 'paid', tone: 'green', icon: CheckCircle2 },
                  { key: 'unpaid', filter: 'unpaid', tone: 'orange', icon: Clock3 },
                  { key: 'overdue', filter: 'overdue', tone: 'red', icon: AlertTriangle },
                ] as const
              ).map((card) => (
                <StatCard
                  key={card.key}
                  size="sm"
                  tone={card.tone}
                  icon={card.icon}
                  label={t(`paymentManagement.summary.${card.key}`)}
                  value={summary[card.key]}
                  active={status === card.filter}
                  onClick={() => {
                    setStatus(card.filter)
                    setPage(1)
                  }}
                />
              ))}
            </StatCardGrid>
          )}

          <section className="border-app-border bg-surface flex mt-2 min-h-[520px] shrink-0 flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:flex-1">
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
                money={money}
                date={date}
              />
            )}
            {tab === 'transactions' && (
              <TransactionsTable
                rows={transactions}
                pagination={clientPagination}
                money={money}
                dateTime={dateTime}
              />
            )}
            {tab === 'invoices' && (
              <InvoicesTable
                rows={invoices}
                pagination={clientPagination}
                money={money}
                date={date}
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
        </>
      )}
    </div>
  )
}
