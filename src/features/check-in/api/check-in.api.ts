import { httpClient } from '../../../common/services/axios'
import { isNotFoundError } from '../../../common/services/interceptor'
import { roomTransferRequestApi } from '../../room-transfer-requests/api/room-transfer-request.api'
import type { RoomTransferFormDraft } from '../../../common/types'
import type {
  CheckInPreviousLocation,
  CheckInRecord,
  CheckInRoomTransferRequest,
  CheckInSubmissionResult,
  CheckInRoomTransferResult,
  CheckInType,
  HandoverAsset,
} from '../../../common/types/check-in.type'
import type { RoomTransferRequestStatus } from '../../../common/types/room-transfer-request.type'

interface CheckInRecordDto {
  id: string
  registrationId: string
  studentId: string
  roomId: string
  roomCode: string
  bedId: string
  bedCode: string
  building: string
  floor: string
  roomType: string
  expectedCheckInDate: string
  actualCheckInDate: string | null
  stayStartDate: string
  status: string
  assets: HandoverAsset[]
  initialElectricity: number | null
  initialWater: number | null
  depositPaid: number | null
  hasSignature: boolean
  lockedAt: string | null
  checkInType: CheckInType | null
  roomTransferRequestId: string | null
  previousLocation: CheckInPreviousLocation | null
  availableFrom?: string | null
  canSubmit?: boolean | null
  bedHandoverPending?: boolean | null
}

function mapRecord(dto: CheckInRecordDto): CheckInRecord {
  return {
    id: dto.id,
    registrationId: dto.registrationId,
    studentId: dto.studentId,
    roomId: dto.roomId,
    roomCode: dto.roomCode,
    bedId: dto.bedId,
    bedCode: dto.bedCode,
    building: dto.building,
    floor: dto.floor,
    roomType: dto.roomType,
    expectedCheckInDate: dto.expectedCheckInDate,
    actualCheckInDate: dto.actualCheckInDate ?? undefined,
    stayStartDate: dto.stayStartDate,
    status: dto.status as CheckInRecord['status'],
    assets: dto.assets,
    initialElectricity: dto.initialElectricity ?? 0,
    initialWater: dto.initialWater ?? 0,
    depositPaid: dto.depositPaid ?? 0,
    hasSignature: dto.hasSignature,
    lockedAt: dto.lockedAt ?? undefined,
    checkInType: dto.checkInType ?? 'registration',
    roomTransferRequestId: dto.roomTransferRequestId ?? undefined,
    previousLocation: dto.previousLocation ?? undefined,
    availableFrom: dto.availableFrom ?? undefined,
    canSubmit: dto.canSubmit ?? true,
    bedHandoverPending: dto.bedHandoverPending ?? false,
  }
}

async function findExistingRoomTransferRequest(
  checkInId: string,
): Promise<CheckInRoomTransferRequest | undefined> {
  const page = await roomTransferRequestApi.getMine(0, 50)
  const match = page.content.find((request) => request.originCheckInId === checkInId)
  if (!match) return undefined
  return {
    id: match.id,
    status: match.status,
    submittedAt: match.submittedAt,
    desiredBuilding: match.desiredLocation.building,
    desiredRoom: match.desiredLocation.room,
    desiredBed: match.desiredLocation.bed,
    reason: match.reason,
  }
}

export async function getPendingCheckIn(): Promise<CheckInRecord | null> {
  let record: CheckInRecordDto
  try {
    record = await httpClient<CheckInRecordDto>('/student/check-in', { method: 'POST' })
  } catch (error) {
    if (isNotFoundError(error)) return null
    throw error
  }
  const mapped = mapRecord(record)
  mapped.roomTransferRequest = await findExistingRoomTransferRequest(mapped.id).catch(
    () => undefined,
  )
  return mapped
}

export async function updateAssetEvaluation(
  checkInId: string,
  assetId: string,
  body: {
    status: 'ok' | 'issue'
    issueType?: string
    note?: string
    evidenceAttachmentIds?: string[]
  },
): Promise<CheckInRecord> {
  const dto = await httpClient<CheckInRecordDto>(
    `/student/check-in/${checkInId}/assets/${assetId}`,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    },
  )
  return mapRecord(dto)
}

export async function submitCheckIn(data: {
  recordId: string
  hasSignature: boolean
}): Promise<CheckInSubmissionResult> {
  return httpClient<CheckInSubmissionResult>(`/student/check-in/${data.recordId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ hasSignature: data.hasSignature }),
  })
}

/**
 * Gửi yêu cầu chuyển phòng phát sinh từ biên bản nhận phòng có sự cố. Yêu cầu đi
 * theo đúng luồng chuyển phòng hiện có nên được đưa vào danh sách yêu cầu của sinh viên.
 */
export async function submitCheckInRoomTransfer(
  checkInId: string,
  draft: RoomTransferFormDraft,
): Promise<CheckInRoomTransferResult> {
  const dto = await httpClient<{
    id: string
    status: RoomTransferRequestStatus
    submittedAt: string
    desiredLocation: { building: string; room: string; bed: string }
    reason: string
  }>(`/student/check-in/${checkInId}/room-transfer-request`, {
    method: 'POST',
    body: JSON.stringify({
      desiredBuildingId: draft.desiredBuildingId,
      desiredFloorId: draft.desiredFloorId || undefined,
      desiredRoomId: draft.desiredRoomId,
      desiredBedId: draft.desiredBedId,
      reason: draft.description,
      preferredInspectionDate: draft.preferredInspectionDate,
      priceDifferenceAcknowledged: draft.priceDifferenceRequired
        ? draft.priceDifferenceAcknowledged
        : undefined,
    }),
  })
  return {
    request: {
      id: dto.id,
      status: dto.status,
      submittedAt: dto.submittedAt,
      desiredBuilding: dto.desiredLocation.building,
      desiredRoom: dto.desiredLocation.room,
      desiredBed: dto.desiredLocation.bed,
      reason: dto.reason,
    },
  }
}
