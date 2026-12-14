import { TabButton } from '../../../common/components/Tabs'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { AlertTriangle, CheckCircle2, Clock3, ReceiptText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  PageSkeleton,
  PermissionGate,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
  Skeleton,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  RefreshButton,
  StayTermDropdown,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useDebounce } from '../../../common/hooks/useDebounce'
import type {
  BillStatus,
  BillType,
  ChargeType,
  DataTableSort,
  ManagedPaymentStatus,
  PaymentLedgerQuery,
  PaymentMethod,
  PaymentTab,
  ReceivableSummary,
  ReconciliationStatus,
  ReconciliationSummary,
} from '../../../common/types'
import { useBillsAdmin } from '../../bills/hooks/useBillsAdmin'
import { paymentApi } from '../api/payment.api'
import { BillsTable, ReceivablesTable, TransactionsTable } from '../components/PaymentTables'
import { SepayReconciliationPanel } from '../components/SepayReconciliationPanel'
import { usePagedResource, useRemoteResource } from '../../../common/hooks/useRemoteResource'
import { formatDateTime } from '../../../common/utils/date'
import { sortQuery } from '../../../common/utils/search-body'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'
import { useKeywordFromUrl } from '../../../common/hooks/useKeywordFromUrl'

type PaymentFilters = {
  billStatus: 'all' | BillStatus
  billType: 'all' | BillType
  dateFrom: string
  dateTo: string
  building: string
  method: 'all' | PaymentMethod
  status: 'all' | ManagedPaymentStatus
  chargeType: 'all' | ChargeType
  reconciliationStatus: 'all' | ReconciliationStatus
}

const DEFAULT_PAYMENT_FILTERS: PaymentFilters = {
  billStatus: 'all',
  billType: 'all',
  dateFrom: '',
  dateTo: '',
  building: 'all',
  method: 'all',
  status: 'all',
  chargeType: 'all',
  reconciliationStatus: 'all',
}

const TABS: PaymentTab[] = ['receivables', 'transactions', 'bills', 'reconciliation']
const CHARGE_TYPES: Array<'all' | ChargeType> = [
  'all',
  'registration',
  'maintenanceCost',
  'checkoutSettlement',
  'roomTransferSettlement',
]
const RECONCILIATION_STATUSES: Array<'all' | ReconciliationStatus> = [
  'all',
  'MATCHED',
  'REVIEW_REQUIRED',
  'RESOLVED',
]
const EMPTY_SUMMARY: ReceivableSummary = {
  total: 0,
  paid: 0,
  unpaid: 0,
  overdue: 0,
  collectedAmount: 0,
  outstandingAmount: 0,
}

const optional = <T extends string>(value: T | 'all' | '') =>
  value === 'all' || value === '' ? undefined : value

export function PaymentManagementPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<PaymentTab>('receivables')
  const [keyword, setKeyword] = useState('')
  const [filters, setFilters] = useState<PaymentFilters>(DEFAULT_PAYMENT_FILTERS)
  // Kỳ lưu trú áp dụng cho khoản phải thu, giao dịch và hóa đơn; giữ nguyên khi đổi tab.
  const [stayTerm, setStayTerm] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  // Từ ô tìm kiếm nhanh: mở tab khoản thu với từ khóa (mã khoản thu / sinh viên).
  useKeywordFromUrl((value) => {
    setTab('receivables')
    setKeyword(value)
    setPage(1)
  })
  // Mỗi tab có bộ cột riêng nên chỉ gửi sắp xếp cho tab đang mở; đổi tab thì bỏ sắp xếp.
  const [sort, setSort] = useState<DataTableSort>(null)
  const sortFor = (...tabs: PaymentTab[]) => (tabs.includes(tab) ? sortQuery(sort) : {})
  const sorting = {
    value: sort,
    onChange: (next: DataTableSort) => {
      setSort(next)
      setPage(1)
    },
  }
  const debouncedKeyword = useDebounce(keyword, 350)

  const dateRange = stayTerms.dateRange(stayTerm, filters.dateFrom, filters.dateTo)
  const ledgerQuery: PaymentLedgerQuery = {
    page: page - 1,
    size: pageSize,
    keyword: debouncedKeyword.trim() || undefined,
    status: tab === 'receivables' ? optional(filters.status) : undefined,
    chargeType: optional(filters.chargeType),
    building: optional(filters.building),
    method: tab === 'transactions' ? optional(filters.method) : undefined,
    dateFrom: dateRange.from,
    dateTo: dateRange.to,
    ...sortFor('receivables', 'transactions'),
  }
  useReportExportSource('payments.receivables', (page) =>
    paymentApi.searchReceivables({ ...ledgerQuery, page, size: 100 }),
  )
  useReportExportSource('payments.transactions', (page) =>
    paymentApi.searchTransactions({ ...ledgerQuery, page, size: 100 }),
  )
  const ledgerKey = JSON.stringify(ledgerQuery)
  const receivables = usePagedResource(ledgerKey, stayTerms.ready && tab === 'receivables', () =>
    paymentApi.searchReceivables(ledgerQuery),
  )
  const transactions = usePagedResource(ledgerKey, stayTerms.ready && tab === 'transactions', () =>
    paymentApi.searchTransactions(ledgerQuery),
  )
  const reconciliationQuery = {
    page: page - 1,
    size: pageSize,
    keyword: debouncedKeyword.trim() || undefined,
    processingStatus: optional(filters.reconciliationStatus),
    ...sortFor('reconciliation'),
  }
  useReportExportSource('payments.reconciliation', (page) =>
    paymentApi.searchReconciliation({ ...reconciliationQuery, page, size: 100 }),
  )
  const reconciliation = usePagedResource(
    JSON.stringify(reconciliationQuery),
    tab === 'reconciliation',
    () => paymentApi.searchReconciliation(reconciliationQuery),
  )

  const {
    items: billItems,
    totalElements: billTotalElements,
    isLoading: isBillsLoading,
    error: billsError,
    reload: reloadBills,
  } = useBillsAdmin(
    {
      page: page - 1,
      size: pageSize,
      keyword: tab === 'bills' ? debouncedKeyword || undefined : undefined,
      status: filters.billStatus === 'all' ? undefined : filters.billStatus,
      billType: filters.billType === 'all' ? undefined : filters.billType,
      stayTermId: stayTerm || undefined,
      ...sortFor('bills'),
    },
    stayTerms.ready && tab === 'bills',
  )

  // Tòa có khoản thu (lấy từ dữ liệu thanh toán) cho bộ lọc.
  const buildings =
    useRemoteResource('buildings', true, () => paymentApi.filterOptions()).data?.buildings ?? []

  // Thẻ thống kê khoản phải thu: cùng bộ lọc với danh sách, trừ trạng thái và phân trang.
  const summaryQuery = {
    keyword: ledgerQuery.keyword,
    chargeType: ledgerQuery.chargeType,
    building: ledgerQuery.building,
    dateFrom: ledgerQuery.dateFrom,
    dateTo: ledgerQuery.dateTo,
  }
  const summaryResource = useRemoteResource(
    JSON.stringify(summaryQuery),
    stayTerms.ready && tab === 'receivables',
    () => paymentApi.summarizeReceivables(summaryQuery),
  )
  const summary: ReceivableSummary = summaryResource.data ?? EMPTY_SUMMARY

  // Đếm giao dịch đối soát; tải cả khi ở tab khác để hiện số giao dịch cần xử lý trên tab.
  const reconciliationSummaryResource = useRemoteResource<ReconciliationSummary>(
    'reconciliation-summary',
    true,
    () => paymentApi.reconciliationSummary(),
  )
  const reconciliationSummary = reconciliationSummaryResource.data

  useEffect(() => {
    if (billsError && tab === 'bills') notify(billsError, 'error')
  }, [billsError, notify, tab])

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const money = (value: number) => new Intl.NumberFormat(locale).format(value)
  const dateTime = (value: string) => formatDateTime(new Date(value))

  const optionLabel = (optionKey: string, option: string) =>
    optionKey === 'paymentManagement.buildings' && option !== 'all'
      ? t('paymentManagement.buildings.named', { name: option })
      : t(`${optionKey}.${option}`)
  const selectOptions = (options: string[], optionKey: string) =>
    options.map((value) => ({ value, label: optionLabel(optionKey, value) }))

  // Chỉ hiện chip cho bộ lọc thuộc tab hiện tại và khác mặc định.
  const chipFields: Record<PaymentTab, Array<{ key: keyof PaymentFilters; optionKey?: string }>> = {
    receivables: [
      { key: 'dateFrom' },
      { key: 'dateTo' },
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
    bills: [
      { key: 'billStatus', optionKey: 'bills.status' },
      { key: 'billType', optionKey: 'bills.type' },
    ],
    // Trạng thái đối soát lọc bằng dãy nút ngay trên bảng, không có tìm kiếm nâng cao.
    reconciliation: [],
  }
  const activeChips = chipFields[tab]
    .filter(({ key }) => filters[key] !== DEFAULT_PAYMENT_FILTERS[key])
    .map(({ key, optionKey }) => ({
      key,
      label: optionKey
        ? optionLabel(optionKey, filters[key])
        : `${t(key === 'dateFrom' ? 'searchToolbar.from' : 'searchToolbar.to')} ${filters[key]}`,
    }))

  const pagination = (totalItems: number) => ({
    currentPage: page,
    pageSize,
    totalItems,
    onPageChange: setPage,
    onPageSizeChange: (size: number) => {
      setPageSize(size)
      setPage(1)
    },
  })

  const changeTab = (value: PaymentTab) => {
    setTab(value)
    setKeyword('')
    setFilters(DEFAULT_PAYMENT_FILTERS)
    setSort(null)
    setPage(1)
  }
  const setStatusFilter = (status: 'all' | ManagedPaymentStatus) => {
    setFilters((current) => ({ ...current, status }))
    setPage(1)
  }
  const setReconciliationFilter = (reconciliationStatus: 'all' | ReconciliationStatus) => {
    setFilters((current) => ({ ...current, reconciliationStatus }))
    setPage(1)
  }

  const reconciliationCount = (status: 'all' | ReconciliationStatus) => {
    if (!reconciliationSummary) return 0
    return {
      all: reconciliationSummary.total,
      MATCHED: reconciliationSummary.matched,
      REVIEW_REQUIRED: reconciliationSummary.reviewRequired,
      RESOLVED: reconciliationSummary.resolved,
    }[status]
  }

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(receivables.isLoading)

  // Tải lại dữ liệu của tab đang mở (kèm thẻ thống kê của tab đó).
  const tabLoading = {
    receivables: receivables.isLoading,
    transactions: transactions.isLoading,
    bills: isBillsLoading,
    reconciliation: reconciliation.isLoading,
  }[tab]
  const reloadTab = () => {
    if (tab === 'receivables') {
      receivables.reload()
      summaryResource.reload()
    } else if (tab === 'transactions') transactions.reload()
    else if (tab === 'bills') void reloadBills()
    else {
      reconciliation.reload()
      reconciliationSummaryResource.reload()
    }
  }
  if (!ready)
    return (
      <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
        <SkeletonPageHeader title={t('paymentManagement.title')} actions={['w-28']} />
        <div className="border-app-border flex shrink-0 gap-6 border-b px-4 py-3">
          {TABS.map((item) => (
            <Skeleton key={item} className="h-4 w-24" />
          ))}
        </div>
        <div className="border-app-border bg-surface flex shrink-0 gap-2 rounded-xl border p-3">
          <Skeleton className="h-10 min-w-48 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-28 rounded-lg" />
        </div>
        <SkeletonStatCards count={4} size="sm" />
        <SkeletonTablePanel tabs={4} columns={8} className="min-h-[520px] xl:min-h-0 xl:flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('paymentManagement.title')}</h1>
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.BILL_MANAGE}>
            <ExportButton tableId={`payments.${tab}`} />
          </PermissionGate>
          <RefreshButton onClick={reloadTab} loading={tabLoading} />
        </div>
      </header>

      <nav
        role="tablist"
        className="border-app-border flex shrink-0 overflow-x-auto border-b"
        aria-label={t('paymentManagement.title')}
      >
        {TABS.map((item) => (
          <TabButton key={item} type="button" onClick={() => changeTab(item)} active={tab === item}>
            {t(`paymentManagement.tabs.${item}`)}
            {item === 'reconciliation' && (reconciliationSummary?.reviewRequired ?? 0) > 0 && (
              <span className="soft-danger rounded-full px-2 py-0.5 text-[11px]">
                {reconciliationSummary?.reviewRequired}
              </span>
            )}
          </TabButton>
        ))}
      </nav>

      <section className="border-app-border bg-surface shrink-0 rounded-xl border p-3">
        <SearchToolbar<PaymentFilters>
          inline
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t(`paymentManagement.search.${tab}`)}
          leading={
            tab === 'reconciliation' ? undefined : (
              <StayTermDropdown
                filter={stayTerms}
                value={stayTerm}
                onChange={(value) => {
                  setStayTerm(value)
                  setPage(1)
                }}
              />
            )
          }
          filters={filters}
          defaultFilters={DEFAULT_PAYMENT_FILTERS}
          onApply={(next) => {
            setFilters(next)
            setPage(1)
          }}
          activeChips={activeChips}
          renderFields={
            tab === 'reconciliation'
              ? undefined
              : (draft, setField) => {
                  if (tab === 'bills') {
                    return (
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
                            [
                              'all',
                              'maintenanceCost',
                              'checkoutSettlement',
                              'roomTransferSettlement',
                            ],
                            'bills.type',
                          )}
                        />
                      </>
                    )
                  }
                  return (
                    <>
                      <SearchDateRange
                        label={t(
                          tab === 'transactions'
                            ? 'paymentManagement.filters.paidTime'
                            : 'paymentManagement.filters.createdTime',
                        )}
                        from={draft.dateFrom}
                        to={draft.dateTo}
                        onFromChange={(value) => setField('dateFrom', value)}
                        onToChange={(value) => setField('dateTo', value)}
                      />
                      <SearchSelect
                        label={t('paymentManagement.filters.building')}
                        value={draft.building}
                        onChange={(value) => setField('building', value)}
                        options={selectOptions(
                          ['all', ...buildings],
                          'paymentManagement.buildings',
                        )}
                      />
                      {tab === 'transactions' ? (
                        <SearchSelect
                          label={t('paymentManagement.filters.method')}
                          value={draft.method}
                          onChange={(value) => setField('method', value as 'all' | PaymentMethod)}
                          options={selectOptions(
                            ['all', 'transfer', 'cash', 'other'],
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
                        options={selectOptions(CHARGE_TYPES, 'paymentManagement.chargeTypes')}
                      />
                    </>
                  )
                }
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
              active={filters.status === card.filter}
              onClick={() => setStatusFilter(card.filter)}
            />
          ))}
        </StatCardGrid>
      )}

      <section className="border-app-border bg-surface flex min-h-[520px] shrink-0 flex-col overflow-hidden rounded-xl border xl:min-h-0 xl:flex-1">
        {(tab === 'receivables' || tab === 'reconciliation' || tab === 'transactions') && (
          <div className="border-app-border flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
            {tab === 'receivables' &&
              (['all', 'paid', 'unpaid', 'overdue'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStatusFilter(item)}
                  className={`${filters.status === item ? 'border-primary text-primary soft-primary' : 'border-app-border text-app-muted'} rounded-lg border px-3 py-2 font-medium`}
                >
                  {t(`paymentManagement.status.${item}`)} (
                  {item === 'all' ? summary.total : summary[item]})
                </button>
              ))}
            {tab === 'receivables' && (
              <p className="text-app-muted ml-auto text-[13px]">
                {t('paymentManagement.summary.collectedAmount')}{' '}
                <strong className="text-success">{money(summary.collectedAmount)}</strong>
                {' · '}
                {t('paymentManagement.summary.outstandingAmount')}{' '}
                <strong className="text-danger">{money(summary.outstandingAmount)}</strong>
              </p>
            )}
            {tab === 'reconciliation' &&
              RECONCILIATION_STATUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReconciliationFilter(item)}
                  className={`${filters.reconciliationStatus === item ? 'border-primary text-primary soft-primary' : 'border-app-border text-app-muted'} rounded-lg border px-3 py-2 font-medium`}
                >
                  {t(`paymentManagement.reconciliation.status.${item}`)} (
                  {reconciliationCount(item)})
                </button>
              ))}
          </div>
        )}

        {tab === 'receivables' && (
          <ReceivablesTable
            rows={receivables.items}
            isLoading={receivables.isLoading}
            pagination={pagination(receivables.totalElements)}
            sorting={sorting}
            dateTime={dateTime}
          />
        )}
        {tab === 'transactions' && (
          <TransactionsTable
            rows={transactions.items}
            isLoading={transactions.isLoading}
            pagination={pagination(transactions.totalElements)}
            sorting={sorting}
            dateTime={dateTime}
          />
        )}
        {tab === 'bills' && (
          <BillsTable
            rows={billItems}
            isLoading={isBillsLoading}
            pagination={pagination(billTotalElements)}
            sorting={sorting}
            dateTime={dateTime}
          />
        )}
        {tab === 'reconciliation' && (
          <SepayReconciliationPanel
            rows={reconciliation.items}
            isLoading={reconciliation.isLoading}
            pagination={pagination(reconciliation.totalElements)}
            sorting={sorting}
            money={money}
            dateTime={dateTime}
            onResolved={() => {
              reconciliation.reload()
              reconciliationSummaryResource.reload()
            }}
          />
        )}
      </section>
    </div>
  )
}
