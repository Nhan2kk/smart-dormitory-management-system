import type { RegistrationRecord, ResidencyRecordResponse } from '../../../common/types'

/** Màn hình nhận phòng đang hiện: biên bản chờ xử lý hoặc một trong 3 trạng thái tổng quan. */
export type CheckInView = 'pending' | 'checkedIn' | 'processing' | 'notRegistered'

/** Đơn đăng ký còn đang đi tới bước nhận phòng (chưa bị từ chối / hủy / hết hạn / trả phòng). */
export const IN_PROGRESS_REGISTRATION = ['pending_payment', 'paid', 'approved'] as const

/** Trạng thái tổng quan khi không có biên bản chờ: đã nhận phòng / đơn đang xử lý / chưa đăng ký. */
export function overviewStateOf(
  residency: ResidencyRecordResponse | null,
  registration: RegistrationRecord | null,
): Exclude<CheckInView, 'pending'> {
  if (residency) return 'checkedIn'
  if (registration && (IN_PROGRESS_REGISTRATION as readonly string[]).includes(registration.status))
    return 'processing'
  return 'notRegistered'
}

const STORAGE_KEY = 'checkIn.lastView'
const VIEWS: CheckInView[] = ['pending', 'checkedIn', 'processing', 'notRegistered']

/**
 * Màn đã hiện ở lần trước (lưu trên trình duyệt) để khung chờ khớp giao diện sắp hiện.
 * Không đọc được (chế độ riêng tư, bị chặn) thì mặc định "đã nhận phòng".
 */
export function readLastCheckInView(): CheckInView {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY) as CheckInView | null
    return value && VIEWS.includes(value) ? value : 'checkedIn'
  } catch {
    return 'checkedIn'
  }
}

export function saveLastCheckInView(view: CheckInView) {
  try {
    window.localStorage.setItem(STORAGE_KEY, view)
  } catch {
    // Không lưu được thì lần sau dùng khung chờ mặc định.
  }
}
