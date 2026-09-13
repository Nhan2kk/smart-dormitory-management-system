import type { RoomTransferRequestStatus } from '../../common/types'

export const STATUS_CLASS: Record<RoomTransferRequestStatus, string> = {
  pending: 'soft-warning',
  awaiting_settlement: 'soft-accent',
  approved: 'soft-success',
  rejected: 'soft-danger',
  expired: 'bg-surface-muted text-app-muted',
}
