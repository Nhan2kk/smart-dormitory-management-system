export type PaymentTab = 'receivables' | 'transactions' | 'bills' | 'reconciliation'
export type ManagedPaymentStatus = 'paid' | 'unpaid' | 'overdue'
/** Loại khoản thu thực có trong hệ thống: phí đăng ký KTX và các loại hoá đơn phát sinh. */
export type ChargeType =
  'registration' | 'maintenanceCost' | 'checkoutSettlement' | 'roomTransferSettlement'
export type PaymentMethod = 'transfer' | 'cash' | 'other'
export type PaymentSourceType = 'REGISTRATION' | 'BILL'

export interface PaymentStudent {
  studentCode: string | null
  studentName: string | null
  room: string | null
  building: string | null
}

export interface Receivable extends PaymentStudent {
  id: string
  sourceType: PaymentSourceType
  code: string
  chargeType: ChargeType
  amount: number
  collected: number
  createdAt: string
  dueDate: string | null
  status: ManagedPaymentStatus
  paidAt: string | null
}

export interface PaymentTransaction extends PaymentStudent {
  id: string
  sourceType: PaymentSourceType
  transactionCode: string
  referenceCode: string | null
  paidAt: string | null
  chargeType: ChargeType
  amount: number
  method: PaymentMethod
}

export interface ReceivableSummary {
  total: number
  paid: number
  unpaid: number
  overdue: number
  collectedAmount: number
  outstandingAmount: number
}

export interface PaymentLedgerQuery {
  page: number
  size: number
  keyword?: string
  status?: ManagedPaymentStatus
  chargeType?: ChargeType
  building?: string
  method?: PaymentMethod
  dateFrom?: string
  dateTo?: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

/** Đã khớp (thành công) | Cần xử lý | Đã xử lý thủ công */
export type ReconciliationStatus = 'MATCHED' | 'REVIEW_REQUIRED' | 'RESOLVED'
export type ReconciliationReviewReason =
  | 'AMOUNT_MISMATCH'
  | 'REGISTRATION_NOT_PENDING'
  | 'ALREADY_PAID'
  | 'BILL_NOT_PAYABLE'
  | 'NO_CODE'
  | 'CODE_NOT_FOUND'

export interface SepayReconciliation extends PaymentStudent {
  id: number
  transactionDate: string | null
  receivedAt: string
  gateway: string | null
  paymentCode: string | null
  content: string | null
  referenceCode: string | null
  transferAmount: number
  expectedAmount: number | null
  status: ReconciliationStatus
  reviewReason: ReconciliationReviewReason | null
  /** Khoản được trả: phí đăng ký KTX hoặc hoá đơn phát sinh. */
  targetType: PaymentSourceType
  registrationId: string | null
  billId: string | null
  title: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  resolutionNote: string | null
}

export interface ReconciliationSummary {
  total: number
  matched: number
  reviewRequired: number
  resolved: number
}
