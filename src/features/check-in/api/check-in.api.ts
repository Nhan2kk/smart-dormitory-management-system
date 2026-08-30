import { MOCK_PENDING_CHECK_IN } from '../../../mocks/check-in.mock'
import type { CheckInRecord } from '../../../common/types/check-in.type'

export async function getPendingCheckIn(): Promise<CheckInRecord | null> {
  // This feature does not have a BE endpoint yet. Keep its mock independent from
  // the global flag so the rest of the application can continue using the BE.
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_PENDING_CHECK_IN), 350))
}

export async function submitCheckIn(data: {
  recordId: string
  assets: { id: string; status: 'ok' | 'issue'; note?: string }[]
  hasIssue: boolean
  issueDescription?: string
  hasSignature: boolean
}): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => {
      void data
      resolve(true)
    }, 600)
  })
}
