import type { BillStatus, ManagedPaymentStatus } from '../../common/types'

export const BILL_STATUS_CLASS: Record<BillStatus, string> = {
  pending: 'soft-warning',
  paid: 'soft-success',
  failed: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
}

export const PAYMENT_STATUS_CLASS: Record<ManagedPaymentStatus, string> = {
  paid: 'soft-success',
  unpaid: 'soft-warning',
  overdue: 'soft-danger',
}
