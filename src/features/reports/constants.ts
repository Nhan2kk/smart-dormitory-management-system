import type { DebtReportStatus, RevenueCategory, RoomReportStatus } from '../../common/types'

export const REVENUE_CATEGORIES: RevenueCategory[] = ['room', 'utilities', 'services', 'penalties']

export const DEBT_STATUS_CLASS: Record<DebtReportStatus, string> = {
  overdue: 'soft-danger',
  reminder: 'soft-warning',
  new: 'soft-primary',
  paid: 'soft-success',
}

export const ROOM_STATUS_CLASS: Record<RoomReportStatus, string> = {
  occupied: 'soft-success',
  vacant: 'soft-warning',
  maintenance: 'soft-danger',
}
