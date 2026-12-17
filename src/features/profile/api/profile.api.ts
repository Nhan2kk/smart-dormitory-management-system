import { httpClient } from '../../../common/services/axios'
import type {
  DormFinancialStatus,
  Gender,
  ResidencyStatus,
  StudentAccountProfile,
  StudentStatus,
} from '../../../common/types'

type EmergencyContactResponse = {
  id: string
  fullName: string
  relationship: string
  phone: string
  address: string
}

type StudentProfileResponse = {
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string | null
  email: string | null
  phone: string | null
  address: string | null
  faculty: string | null
  course: string | null
  educationSystem: string | null
  enrollmentDate: string | null
  educationLevel: string | null
  campus: string | null
  className: string | null
  major: string | null
  specialization: string | null
  university: string | null
  coursePeriod: string | null
  currentAcademicYear: string | null
  placeOfBirth: string | null
  nationality: string | null
  ethnicity: string | null
  religion: string | null
  studentType: string | null
  policyCategory: string | null
  region: string | null
  documentType: string | null
  cccd: string | null
  documentIssueDate: string | null
  documentIssuedBy: string | null
  documentExpiryDate: string | null
  contactAddress: string | null
  accountHolder: string | null
  accountNumber: string | null
  bankName: string | null
  bankBranch: string | null
  status: StudentStatus
  dormFinancialStatus?: DormFinancialStatus | null
  residencyStatus?: ResidencyStatus | null
  createdAt: string
  emergencyContacts: EmergencyContactResponse[]
}

const text = (value: string | null | undefined) => value ?? ''

function mapDocumentType(value: string | null): 'citizenId' | 'passport' {
  return value?.toLocaleLowerCase('vi').includes('hộ chiếu') ||
    value?.toLowerCase().includes('passport')
    ? 'passport'
    : 'citizenId'
}

function mapProfile(response: StudentProfileResponse): StudentAccountProfile {
  const religion = text(response.religion)

  return {
    fullName: response.fullName,
    studentCode: response.studentCode,
    className: text(response.className),
    status: response.status === 'inactive' ? 'inactive' : 'active',
    role: 'STUDENT',
    createdAt: response.createdAt,
    dormFinancialStatus: response.dormFinancialStatus ?? null,
    residencyStatus: response.residencyStatus ?? null,
    personal: {
      birthDate: text(response.dateOfBirth),
      birthPlace: text(response.placeOfBirth),
      gender: response.gender,
      nationality: text(response.nationality),
      ethnicity: text(response.ethnicity),
      religion: religion.toLocaleLowerCase('vi') === 'không' ? 'none' : religion,
      maritalStatus: 'single',
      bloodType: '',
      email: text(response.email),
      phone: text(response.phone),
      beneficiaryGroup: text(response.studentType),
      policyCategory: text(response.policyCategory),
      region: text(response.region),
    },
    identity: {
      documentType: mapDocumentType(response.documentType),
      documentNumber: text(response.cccd),
      issuedAt: text(response.documentIssueDate),
      issuedBy: text(response.documentIssuedBy),
      expiresAt: text(response.documentExpiryDate),
    },
    contact: {
      permanentAddress: text(response.address),
      currentAddress: text(response.contactAddress),
    },
    education: {
      university: text(response.university),
      faculty: text(response.faculty),
      fieldOfStudy: text(response.major),
      major: text(response.specialization),
      program: text(response.educationSystem),
      enrollmentDate: text(response.enrollmentDate),
      educationLevel: text(response.educationLevel),
      campus: text(response.campus),
      academicPeriod: text(response.coursePeriod),
      currentAcademicYear: text(response.currentAcademicYear),
      cohort: text(response.course),
    },
    emergencyContacts: response.emergencyContacts ?? [],
    account: {
      username: response.studentCode,
      lastPasswordChange: '',
    },
    payment: {
      accountHolder: text(response.accountHolder),
      accountNumber: text(response.accountNumber),
      bank: text(response.bankName),
      bankBranch: text(response.bankBranch),
    },
  }
}

export async function getStudentProfile(): Promise<StudentAccountProfile> {
  const response = await httpClient<StudentProfileResponse>('/student/profile', { method: 'POST' })
  return mapProfile(response)
}

export async function updateStudentProfile(profile: StudentAccountProfile) {
  return structuredClone(profile)
}
