import { MOCK_PENDING_CHECK_IN } from '../../../mocks/check-in.mock'
import { addMockCheckInMaintenanceRequests } from '../../../mocks/student-requests.mock'
import type { CheckInRecord, CheckInSubmissionResult } from '../../../common/types/check-in.type'

let mockCheckInRecord: CheckInRecord = structuredClone(MOCK_PENDING_CHECK_IN)

export async function getPendingCheckIn(): Promise<CheckInRecord | null> {
  // This feature does not have a BE endpoint yet. Keep its mock independent from
  // the global flag so the rest of the application can continue using the BE.
  return new Promise((resolve) =>
    setTimeout(() => resolve(structuredClone(mockCheckInRecord)), 350),
  )
}

export async function submitCheckIn(data: {
  recordId: string
  assets: {
    id: string
    name: string
    status: 'ok' | 'issue'
    issueType?: string
    note?: string
    evidenceNames?: string[]
  }[]
  hasSignature: boolean
}): Promise<CheckInSubmissionResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const completedAt = new Date().toISOString()
      const maintenanceRequests = data.assets
        .filter((asset) => asset.status === 'issue')
        .map((asset, index) => ({
          id: `YCBT-CI-${String(index + 1).padStart(3, '0')}`,
          assetId: asset.id,
          assetName: asset.name,
          source: 'check_in' as const,
          status: 'pending' as const,
          description: asset.note ?? '',
          evidenceNames: asset.evidenceNames ?? [],
        }))
      mockCheckInRecord = {
        ...mockCheckInRecord,
        status: 'completed',
        actualCheckInDate: completedAt,
        lockedAt: completedAt,
        hasSignature: data.hasSignature,
        assets: mockCheckInRecord.assets.map((asset) => {
          const submittedAsset = data.assets.find((item) => item.id === asset.id)
          return submittedAsset ? { ...asset, ...submittedAsset } : asset
        }),
        maintenanceRequests,
      }
      addMockCheckInMaintenanceRequests(maintenanceRequests.map((request) => request.id))
      resolve({
        completedAt,
        maintenanceRequests,
      })
    }, 600)
  })
}
