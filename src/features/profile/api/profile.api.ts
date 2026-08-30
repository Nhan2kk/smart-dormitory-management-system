import type { StudentAccountProfile } from '../../../common/types'
import { MOCK_STUDENT_ACCOUNT_PROFILE } from '../../../mocks/profile.mock'

const STORAGE_KEY = 'smart-dorm.student-profile'

export function getStudentProfile(): StudentAccountProfile {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return structuredClone(MOCK_STUDENT_ACCOUNT_PROFILE)
  try {
    const storedProfile = JSON.parse(stored) as Partial<StudentAccountProfile>
    return {
      ...structuredClone(MOCK_STUDENT_ACCOUNT_PROFILE),
      ...storedProfile,
      personal: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.personal,
        ...storedProfile.personal,
      },
      identity: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.identity,
        ...storedProfile.identity,
      },
      contact: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.contact,
        ...storedProfile.contact,
      },
      education: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.education,
        ...storedProfile.education,
      },
      account: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.account,
        ...storedProfile.account,
      },
      payment: {
        ...MOCK_STUDENT_ACCOUNT_PROFILE.payment,
        ...storedProfile.payment,
      },
    }
  } catch {
    return structuredClone(MOCK_STUDENT_ACCOUNT_PROFILE)
  }
}

export async function updateStudentProfile(profile: StudentAccountProfile) {
  await new Promise((resolve) => window.setTimeout(resolve, 250))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  return structuredClone(profile)
}
