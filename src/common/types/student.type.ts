export type StudentStatus = 'active' | 'reserved' | 'inactive'
export type Gender = 'male' | 'female' | 'other'
export type Student = {
  id: string
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string
  email: string
  phone: string
  faculty: string
  course: string
  roomNumber: string | null
  status: StudentStatus
  createdAt: string
}
export type StudentInput = Omit<Student, 'id' | 'createdAt'>
export type StudentFilters = { keyword: string; status: StudentStatus | 'all'; room: string }
export type StudentErrors = Partial<Record<keyof StudentInput, string>>
export type StudentPanel =
  | { mode: 'create' }
  | { mode: 'edit'; student: Student }
  | { mode: 'view'; student: Student }
  | null
