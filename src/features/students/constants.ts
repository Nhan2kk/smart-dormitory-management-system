import type { StudentInput, StudentStatus } from '../../common/types'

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
export const EMPTY_STUDENT: StudentInput = {
  studentCode: '',
  fullName: '',
  gender: 'male',
  dateOfBirth: '',
  email: '',
  phone: '',
  faculty: '',
  course: 'K47',
  roomNumber: null,
  status: STUDENT_STATUS.RESERVED,
}
