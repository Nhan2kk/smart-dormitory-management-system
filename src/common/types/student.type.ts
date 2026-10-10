export type StudentStatus = 'active' | 'reserved' | 'inactive'
export type Gender = 'male' | 'female' | 'other'

/** Trạng thái lưu trú do BE suy ra (xem StudentResidencyResolver), theo thứ tự ưu tiên. */
export type ResidencyStatus =
  | 'checkout_pending'
  | 'awaiting_check_in'
  | 'resident'
  | 'registering'
  | 'checked_out'
  | 'not_registered'

export type DormFinancialStatus = 'cleared' | 'unsettled'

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
  dormFinancialStatus?: DormFinancialStatus | null
  // Các trường bổ sung BE trả về trong hồ sơ sinh viên (đều có thể thiếu/null)
  className?: string | null
  placeOfBirth?: string | null
  nationality?: string | null
  ethnicity?: string | null
  religion?: string | null
  studentType?: string | null
  policyCategory?: string | null
  region?: string | null
  documentType?: string | null
  documentIssueDate?: string | null
  documentIssuedBy?: string | null
  documentExpiryDate?: string | null
  contactAddress?: string | null
  university?: string | null
  campus?: string | null
  major?: string | null
  specialization?: string | null
  educationSystem?: string | null
  educationLevel?: string | null
  enrollmentDate?: string | null
  coursePeriod?: string | null
  currentAcademicYear?: string | null
  accountHolder?: string | null
  accountNumber?: string | null
  bankName?: string | null
  bankBranch?: string | null
  emergencyContacts?: {
    id: string
    fullName: string
    relationship: string
    phone: string
    address: string
  }[]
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

/** Hồ sơ sinh viên mới gửi BE (thêm thủ công hoặc một dòng trong file nhập). */
export type StudentCreatePayload = {
  studentCode: string
  fullName: string
  gender: Gender | ''
  dateOfBirth: string | null
  cccd: string | null
  email: string | null
  phone: string | null
  address: string | null
  faculty: string | null
  major: string | null
  className: string | null
  course: string | null
  notes: string | null
}

/** Một dòng đọc từ file Excel; `issues` là lỗi phát hiện ngay ở FE (dòng có lỗi không được gửi). */
export type StudentImportDraft = {
  rowNumber: number
  student: StudentCreatePayload
  issues: string[]
}

export type StudentImportResult = {
  total: number
  created: number
  errors: { rowNumber: number; studentCode: string | null; message: string }[]
}
