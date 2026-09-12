import type { RegistrationStatus } from '../../../common/types'

/** Trạng thái thanh toán chỉ có 2 giá trị: chờ thanh toán hoặc đã thanh toán.
 * `paid`, `approved` và `rejected` đều xảy ra sau khi sinh viên đã thanh toán. */
export function isRegistrationPaid(status: RegistrationStatus): boolean {
  return status === 'paid' || status === 'approved' || status === 'rejected'
}

export function formatRegistrationCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}
