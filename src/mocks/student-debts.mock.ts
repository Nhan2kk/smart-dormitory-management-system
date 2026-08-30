import type { StudentDebt, StudentPaymentAccount, StudentPaymentTransaction } from '../common/types'

export const MOCK_STUDENT_PAYMENT_ACCOUNT: StudentPaymentAccount = {
  bankName: 'Techcombank',
  accountNumber: '1903 1234 5678 9012',
  accountHolder: 'NGUYEN HOANG NAM',
}

export const MOCK_STUDENT_DEBTS: StudentDebt[] = [
  {
    id: 'debt-01',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-06',
    chargeType: 'room',
    amount: 1_800_000,
    dueDate: '2025-06-05',
    status: 'overdue',
    dueHint: '2',
  },
  {
    id: 'debt-02',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-07',
    chargeType: 'service',
    amount: 1_000_000,
    dueDate: '2025-07-05',
    status: 'due',
    dueHint: '5',
  },
  {
    id: 'debt-03',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-05',
    chargeType: 'room',
    amount: 1_800_000,
    dueDate: '2025-05-05',
    status: 'paid',
  },
  {
    id: 'debt-04',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-04',
    chargeType: 'room',
    amount: 1_800_000,
    dueDate: '2025-04-05',
    status: 'paid',
  },
  {
    id: 'debt-05',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-03',
    chargeType: 'utilities',
    amount: 1_000_000,
    dueDate: '2025-03-05',
    status: 'paid',
  },
  {
    id: 'debt-06',
    contractCode: 'HD2505-0001',
    room: 'A101 · Tầng 1 · Tòa A',
    period: '2025-02',
    chargeType: 'service',
    amount: 1_000_000,
    dueDate: '2025-02-05',
    status: 'paid',
  },
]

export const MOCK_STUDENT_TRANSACTIONS: StudentPaymentTransaction[] = [
  {
    id: 'transaction-01',
    paidAt: '2025-05-05T09:15:00',
    description: 'paymentMay',
    method: 'bankTransfer',
    amount: 1_800_000,
    receiptFile: 'HD2505-0001-0505.pdf',
  },
  {
    id: 'transaction-02',
    paidAt: '2025-04-05T14:22:00',
    description: 'paymentApril',
    method: 'qrBank',
    amount: 1_800_000,
    receiptFile: 'HD2505-0001-0405.pdf',
  },
]
