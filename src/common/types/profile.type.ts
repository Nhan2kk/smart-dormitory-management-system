import type { ResidencyStatus } from './student.type'

export type EmergencyContact = {
  id: string
  fullName: string
  relationship: string
  phone: string
  address: string
}

export type StudentAccountProfile = {
  fullName: string
  studentCode: string
  className: string
  status: 'active' | 'inactive'
  role: 'STUDENT'
  createdAt: string
  dormFinancialStatus?: 'cleared' | 'unsettled' | null
  /** Trạng thái lưu trú do BE suy ra, cùng giá trị với danh sách sinh viên của admin. */
  residencyStatus?: ResidencyStatus | null
  avatarUrl?: string
  personal: {
    birthDate: string
    birthPlace: string
    gender: 'male' | 'female' | 'other'
    nationality: string
    ethnicity: string
    religion: string
    maritalStatus: 'single' | 'married'
    bloodType: string
    email: string
    phone: string
    beneficiaryGroup: string
    policyCategory: string
    region: string
  }
  identity: {
    documentType: 'citizenId' | 'passport'
    documentNumber: string
    issuedAt: string
    issuedBy: string
    expiresAt: string
  }
  contact: {
    permanentAddress: string
    currentAddress: string
  }
  education: {
    university: string
    faculty: string
    fieldOfStudy: string
    major: string
    program: string
    enrollmentDate: string
    educationLevel: string
    campus: string
    academicPeriod: string
    currentAcademicYear: string
    cohort: string
  }
  emergencyContacts: EmergencyContact[]
  account: {
    username: string
    lastPasswordChange: string
  }
  payment: {
    accountHolder: string
    accountNumber: string
    bank: string
    bankBranch: string
  }
}
