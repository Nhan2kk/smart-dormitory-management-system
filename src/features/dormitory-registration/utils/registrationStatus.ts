import type { RegistrationRecord } from '../../../common/types'

export const REGISTRATION_STATUS_BADGE_STYLES: Record<RegistrationRecord['status'], string> = {
  pending_payment: 'soft-warning',
  paid: 'soft-success',
  approved: 'soft-success',
  rejected: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
  expired: 'soft-danger',
}

export function formatRegistrationCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}
