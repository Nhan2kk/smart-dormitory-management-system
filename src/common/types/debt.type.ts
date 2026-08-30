export type StudentDebtStatus = 'overdue' | 'due' | 'upcoming' | 'paid'

export type StudentDebtChargeType = 'room' | 'utilities' | 'service'

export type StudentDebt = {
  id: string
  contractCode: string
  room: string
  period: string
  chargeType: StudentDebtChargeType
  amount: number
  dueDate: string
  status: StudentDebtStatus
  dueHint?: string
}

export type StudentPaymentTransaction = {
  id: string
  paidAt: string
  description: string
  method: string
  amount: number
  receiptFile: string
}

export type StudentPaymentAccount = {
  bankName: string
  accountNumber: string
  accountHolder: string
}
