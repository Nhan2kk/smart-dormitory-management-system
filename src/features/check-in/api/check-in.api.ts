import { MOCK_PENDING_CHECK_IN } from '../../../mocks/check-in.mock'
import {
  addMockCheckInMaintenanceRequests,
  addMockCheckInRoomTransferRequest,
} from '../../../mocks/student-requests.mock'
import type { RoomTransferFormDraft } from '../../../common/types'
import type {
  CheckInRecord,
  CheckInSubmissionResult,
  CheckInRoomTransferResult,
} from '../../../common/types/check-in.type'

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

/**
 * Gửi yêu cầu chuyển phòng phát sinh từ biên bản nhận phòng có sự cố. Yêu cầu đi
 * theo đúng luồng chuyển phòng hiện có nên được đưa vào danh sách yêu cầu của sinh viên.
 */
export async function submitCheckInRoomTransfer(
  draft: RoomTransferFormDraft,
): Promise<CheckInRoomTransferResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const request = addMockCheckInRoomTransferRequest()
      mockCheckInRecord = {
        ...mockCheckInRecord,
        roomTransferRequest: {
          id: request.id,
          status: request.status,
          submittedAt: request.submittedAt,
          desiredBuilding: draft.desiredBuilding,
          desiredRoom: draft.desiredRoom,
          desiredBed: draft.desiredBed,
          reason: draft.description,
        },
      }
      resolve({ request: mockCheckInRecord.roomTransferRequest! })
    }, 500)
  })
}
