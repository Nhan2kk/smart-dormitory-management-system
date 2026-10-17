import {
  AlertTriangle,
  BadgeCheck,
  CalendarClock,
  Clock3,
  Gavel,
  Scale,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react'
import type {
  RoomServiceState,
  RoomUtilityBillStage,
  UtilityReportStatus,
} from '../../../common/types'

/** Màu (class soft-*) và icon của từng giai đoạn hóa đơn, dùng chung cho bảng, banner, chi tiết. */
export const STAGE_STYLE: Record<RoomUtilityBillStage, { tone: string; icon: LucideIcon }> = {
  IN_TERM: { tone: 'soft-secondary', icon: CalendarClock },
  DUE_SOON: { tone: 'soft-warning', icon: Clock3 },
  OVERDUE_IN_GRACE: { tone: 'soft-warning', icon: AlertTriangle },
  GRACE_FINAL_WARNING: { tone: 'soft-danger', icon: AlertTriangle },
  VIOLATION_PENDING_REVIEW: { tone: 'soft-danger', icon: Scale },
  VIOLATION_RECORDED: { tone: 'soft-danger', icon: ShieldAlert },
  DISCIPLINE_PROPOSED: { tone: 'soft-danger', icon: Gavel },
  PAID: { tone: 'soft-success', icon: BadgeCheck },
}

/** Màu của trạng thái dịch vụ điện nước. */
export const SERVICE_TONE: Record<RoomServiceState, string> = {
  NORMAL: 'soft-success',
  SUSPENSION_PROPOSED: 'soft-warning',
  SUSPENDED: 'soft-danger',
  RESTORE_REQUIRED: 'soft-primary',
}

/** Màu trạng thái báo cáo tách trách nhiệm. */
export const REPORT_TONE: Record<UtilityReportStatus, string> = {
  PENDING: 'soft-warning',
  ACCEPTED: 'soft-success',
  REJECTED: 'soft-danger',
  WITHDRAWN: 'soft-secondary',
}

/** Định dạng ngày giờ theo giờ Việt Nam: "23:59 10/11/2026". */
export function formatVnDateTime(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** Định dạng tiền: "250.000 ₫". */
export function formatMoney(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value) + ' ₫'
}

/** Tháng dạng yyyy-MM (server trả về) theo ngôn ngữ: "tháng 10 năm 2026" / "October 2026". */
export function formatMonth(value: string, locale: string) {
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return value
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(locale, {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  })
}

/** Ngày theo giờ Việt Nam, không kèm giờ: "10/11/2026" (hoặc "10/11" khi `withYear` = false). */
export function formatVnDate(value: string, locale: string, withYear = true) {
  return new Date(value).toLocaleDateString(locale, {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    ...(withYear ? { year: 'numeric' as const } : {}),
  })
}
