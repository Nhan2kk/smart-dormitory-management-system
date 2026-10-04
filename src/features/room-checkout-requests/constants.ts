import type { RoomCheckoutRequestStatus } from '../../common/types'

export const CHECKOUT_STATUS_CLASS: Record<RoomCheckoutRequestStatus, string> = {
  pending: 'soft-warning',
  awaiting_settlement: 'soft-accent',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
