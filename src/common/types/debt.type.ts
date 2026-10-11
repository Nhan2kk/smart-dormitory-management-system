import type {
  ChargeType,
  ManagedPaymentStatus,
  PaymentMethod,
  PaymentSourceType,
} from './payment-management.type'

/** Nhóm khoản trên màn công nợ: còn nợ (gồm quá hạn) | quá hạn | đến hạn 7 ngày | đã trả | tất cả */
export type StudentDebtGroup = 'outstanding' | 'overdue' | 'dueSoon' | 'paid' | 'all'

export interface StudentDebt {
  id: string
  sourceType: PaymentSourceType
  code: string
  title: string
  chargeType: ChargeType
  amount: number
  status: ManagedPaymentStatus
  dueSoon: boolean
  /** Số ngày còn tới hạn theo lịch Việt Nam; âm khi quá hạn; null nếu không có hạn. */
  daysLeft: number | null
  dueDate: string | null
  createdAt: string
  paidAt: string | null
  method: PaymentMethod | null
  transactionCode: string | null
  referenceCode: string | null
  payable: boolean
}

export interface StudentDebtSummary {
  outstandingAmount: number
  outstandingCount: number
  overdueAmount: number
  overdueCount: number
  dueSoonAmount: number
  dueSoonCount: number
  paidAmount: number
  paidCount: number
  paidThisYearAmount: number
}

export type BillPaymentAttemptStatus = 'PENDING' | 'EXPIRED' | 'PAID'

export interface BillPaymentQr {
  billId: string
  attemptId: string
  paymentCode: string
  amount: number
  bankCode: string
  accountNumber: string
  accountHolder: string
  transferContent: string
  qrImageUrl: string
  qrExpiresAt: string
  serverTime: string
  attemptStatus: BillPaymentAttemptStatus
  billStatus: string
}

export interface BillPaymentStatus {
  billId: string
  billStatus: string
  attemptId: string | null
  paymentCode: string | null
  attemptStatus: BillPaymentAttemptStatus | null
  qrExpiresAt: string | null
  paidAt: string | null
  serverTime: string
}

export interface BillPaymentEvent {
  billId: string
  attemptId: string | null
  status: 'PAID'
  billStatus: string
  paidAt: string | null
  amount: number
}
