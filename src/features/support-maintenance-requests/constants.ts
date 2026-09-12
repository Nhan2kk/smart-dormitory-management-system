import type {
  BillStatus,
  SupportMaintenancePriority,
  SupportMaintenanceStatus,
} from '../../common/types'

export const STATUS_CLASS: Record<SupportMaintenanceStatus, string> = {
  pending: 'soft-warning',
  received: 'soft-primary',
  repaired: 'soft-accent',
  completed: 'soft-success',
  reopened: 'soft-secondary',
  rejected: 'soft-danger',
}

export const PRIORITY_CLASS: Record<SupportMaintenancePriority, string> = {
  high: 'soft-danger',
  medium: 'soft-warning',
  low: 'soft-primary',
}

export const BILL_STATUS_CLASS: Record<BillStatus, string> = {
  pending: 'soft-warning',
  paid: 'soft-success',
  failed: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
}
