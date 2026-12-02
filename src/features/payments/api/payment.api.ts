import { httpClient } from '../../../common/services/axios'
import type {
  PaginatedResponse,
  PaymentLedgerQuery,
  PaymentTransaction,
  Receivable,
  ReceivableSummary,
  ReconciliationStatus,
  ReconciliationSummary,
  SepayReconciliation,
} from '../../../common/types'

export interface ReconciliationQuery {
  page: number
  size: number
  processingStatus?: ReconciliationStatus
  keyword?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

const post = <T>(path: string, body?: unknown) =>
  httpClient<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

export const paymentApi = {
  searchReceivables: (query: PaymentLedgerQuery) =>
    post<PaginatedResponse<Receivable>>('/management/payments/receivables/search', query),

  summarizeReceivables: (query: Omit<PaymentLedgerQuery, 'page' | 'size' | 'status'>) =>
    post<ReceivableSummary>('/management/payments/receivables/summary', query),

  searchTransactions: (query: PaymentLedgerQuery) =>
    post<PaginatedResponse<PaymentTransaction>>('/management/payments/transactions/search', query),

  filterOptions: () => post<{ buildings: string[] }>('/management/payments/filter-options'),

  searchReconciliation: (query: ReconciliationQuery) =>
    post<PaginatedResponse<SepayReconciliation>>(
      '/management/payments/sepay-transactions/search',
      query,
    ),

  reconciliationSummary: () =>
    post<ReconciliationSummary>('/management/payments/sepay-transactions/summary'),

  resolveReconciliation: (id: number, note: string) =>
    post<SepayReconciliation>(`/management/payments/sepay-transactions/${id}/resolution`, { note }),
}
