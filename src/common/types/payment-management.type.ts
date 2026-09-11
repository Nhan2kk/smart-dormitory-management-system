export type PaymentTab = 'receivables' | 'transactions' | 'invoices' | 'bills'
export type ManagedPaymentStatus = 'paid' | 'unpaid' | 'overdue'
export type ChargeType = 'dormitory' | 'utilities' | 'service'
export type PaymentMethod = 'vnpay' | 'transfer' | 'cash'

export interface PaymentStudent {
  studentCode: string
  studentName: string
  room: string
  building: string
}

export interface Receivable extends PaymentStudent {
  id: string
  chargeType: ChargeType
  amount: number
  collected: number
  dueDate: string
  status: ManagedPaymentStatus
}

export interface PaymentTransaction extends PaymentStudent {
  id: string
  transactionCode: string
  paidAt: string
  chargeType: ChargeType
  amount: number
  method: PaymentMethod
  referenceCode: string
  status: 'paid'
}

export interface PaymentInvoice extends PaymentStudent {
  id: string
  invoiceCode: string
  issuedAt: string
  chargeType: ChargeType
  amount: number
  dueDate: string
  status: ManagedPaymentStatus
}
