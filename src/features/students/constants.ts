import type { ResidencyStatus, StudentFilters, StudentStatus } from '../../common/types'
import { currentSchoolYear } from '../records/utils/school-year'

/** Mặc định chỉ hiển thị sinh viên khóa hiện tại (niên khóa nhập học năm nay). */
export const DEFAULT_STUDENT_FILTERS: Omit<StudentFilters, 'keyword'> = {
  faculty: '',
  course: currentSchoolYear(),
  room: '',
  residencyStatus: 'all',
}

export const STUDENT_STATUS = {
  ACTIVE: 'active',
  RESERVED: 'reserved',
  INACTIVE: 'inactive',
} as const

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  active: 'students.status.active',
  reserved: 'students.status.reserved',
  inactive: 'students.status.inactive',
}
export const GENDER_LABELS = {
  male: 'students.gender.male',
  female: 'students.gender.female',
  other: 'students.gender.other',
} as const
export const ROOM_OPTIONS = ['A101', 'A102', 'A201', 'B101', 'B202', 'C301']

/** Thứ tự hiển thị trong bộ lọc — theo vòng đời: chưa đăng ký → đăng ký → nhận phòng → ở → trả phòng. */
export const RESIDENCY_STATUSES: ResidencyStatus[] = [
  'not_registered',
  'registering',
  'awaiting_check_in',
  'resident',
  'checkout_pending',
  'checked_out',
]

export const RESIDENCY_CLASSES: Record<ResidencyStatus, string> = {
  not_registered: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
  registering: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
  awaiting_check_in: 'bg-primary/10 text-primary ring-1 ring-primary/30',
  resident: 'bg-success/10 text-success ring-1 ring-success/30',
  checkout_pending: 'bg-warning/10 text-warning ring-1 ring-warning/30',
  checked_out: 'bg-surface-muted text-app ring-1 ring-app-border',
}
