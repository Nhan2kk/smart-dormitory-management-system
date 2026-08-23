import type { StudentErrors, StudentInput } from '../../../common/types'
export function validateStudent(input: StudentInput): StudentErrors {
  const errors: StudentErrors = {}
  if (!/^SV\d{7}$/.test(input.studentCode)) errors.studentCode = 'students.validation.code'
  if (input.fullName.trim().length < 3) errors.fullName = 'students.validation.name'
  if (!/^\S+@\S+\.\S+$/.test(input.email)) errors.email = 'students.validation.email'
  if (!/^0\d{9}$/.test(input.phone)) errors.phone = 'students.validation.phone'
  if (!input.dateOfBirth) errors.dateOfBirth = 'students.validation.birthDate'
  if (input.faculty && !input.faculty.trim()) errors.faculty = 'students.validation.faculty'
  if (input.course && !input.course.trim()) errors.course = 'students.validation.course'
  if (input.status === 'active' && !input.roomNumber) errors.roomNumber = 'students.validation.room'
  return errors
}
