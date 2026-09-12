import type { RoomTransferRequestStatus } from '../../common/types'

export const STATUS_CLASS: Record<RoomTransferRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
