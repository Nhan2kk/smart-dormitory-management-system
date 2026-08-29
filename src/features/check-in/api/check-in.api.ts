import { appConfig } from '../../../config'
import { MOCK_PENDING_CHECK_IN } from '../mocks/check-in.mock'
import type { CheckInRecord } from '../types'

export async function getPendingCheckIn(): Promise<CheckInRecord | null> {
  if (appConfig.useMockData) {
    return new Promise((resolve) => setTimeout(() => resolve(MOCK_PENDING_CHECK_IN), 500))
  }
  // TODO: implement actual API call
  return Promise.resolve(null)
}

export async function submitCheckIn(data: {
  recordId: string
  assets: { id: string; status: 'ok' | 'issue'; note?: string }[]
  hasIssue: boolean
  issueDescription?: string
  hasSignature: boolean
}): Promise<boolean> {
  if (appConfig.useMockData) {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Submitted check-in data:', data)
        resolve(true)
      }, 800)
    })
  }
  // TODO: implement actual API call
  return Promise.resolve(true)
}
