import type { RoomCheckoutRequestStatus } from '../../common/types'

export const CHECKOUT_STATUS_CLASS: Record<RoomCheckoutRequestStatus, string> = {
  pending: 'soft-warning',
  inspection_scheduled: 'soft-primary',
  inspected: 'soft-accent',
  awaiting_settlement: 'soft-accent',
  approved: 'soft-success',
  rejected: 'soft-danger',
  expired: 'bg-surface-muted text-app-muted',
}

export const CHECKOUT_STATUS_VALUES: RoomCheckoutRequestStatus[] = [
  'pending',
  'inspection_scheduled',
  'inspected',
  'awaiting_settlement',
  'approved',
  'rejected',
  'expired',
]
