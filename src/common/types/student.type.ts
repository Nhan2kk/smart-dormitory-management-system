export type StudentStatus = 'active' | 'reserved' | 'inactive'
export type Gender = 'male' | 'female' | 'other'

export type ResidencyStatus = 'resident' | 'checked_out' | 'pending'

export type Student = {
  id: string
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string | null
  cccd?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  faculty?: string | null
  course?: string | null
  emergencyContact?: string | null
  roomNumber?: string | null
  residencyStatus: ResidencyStatus
  startDate?: string | null
  endDate?: string | null
  notes?: string | null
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

export type StudentQuery = StudentFilters & {
  page: number
  size: number
  sortBy?: string | null
  sortDirection?: 'asc' | 'desc' | null
}

export type StudentPanel = { mode: 'view'; student: Student } | null
