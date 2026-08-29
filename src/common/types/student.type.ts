export type StudentStatus = 'active' | 'reserved' | 'inactive'
export type Gender = 'male' | 'female' | 'other'

export type ResidencyStatus = 'resident' | 'checked_out' | 'pending'

export type Student = {
  id: string
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string
  cccd: string
  email: string
  phone: string
  address?: string
  faculty?: string
  course?: string
  emergencyContact?: string
  roomNumber?: string | null
  residencyStatus: ResidencyStatus
  startDate?: string
  endDate?: string
  notes?: string
  status: StudentStatus
  createdAt: string
}

export type StudentFilters = {
  keyword: string
  faculty: string
  course: string
  room: string
  residencyStatus: ResidencyStatus | 'all'
}

export type StudentQuery = StudentFilters & { page: number; size: number }

export type StudentPanel = { mode: 'view'; student: Student } | null
