import type { StudentRequest } from '../common/types'

export const MOCK_STUDENT_REQUESTS: StudentRequest[] = [
  {
    id: 'YCCP001',
    kind: 'roomTransfer',
    summaryKey: 'studentRequests.mock.transferNearSchool',
    submittedAt: '2026-08-20T09:30:00+07:00',
    status: 'pending',
  },
  {
    id: 'YCTP002',
    kind: 'roomCheckout',
    summaryKey: 'studentRequests.mock.checkoutGraduation',
    submittedAt: '2026-08-18T14:15:00+07:00',
    status: 'approved',
  },
  {
    id: 'YCBT003',
    kind: 'supportMaintenance',
    summaryKey: 'studentRequests.mock.lightBroken',
    submittedAt: '2026-08-16T10:20:00+07:00',
    status: 'pending',
  },
  {
    id: 'YCCP004',
    kind: 'roomTransfer',
    summaryKey: 'studentRequests.mock.transferLowerFloor',
    submittedAt: '2026-08-12T16:45:00+07:00',
    status: 'rejected',
  },
  {
    id: 'YCBT005',
    kind: 'supportMaintenance',
    summaryKey: 'studentRequests.mock.sinkLeak',
    submittedAt: '2026-08-10T11:30:00+07:00',
    status: 'approved',
  },
  {
    id: 'YCCP006',
    kind: 'roomTransfer',
    summaryKey: 'studentRequests.mock.transferQuietRoom',
    submittedAt: '2026-08-08T08:40:00+07:00',
    status: 'approved',
  },
  {
    id: 'YCBT007',
    kind: 'supportMaintenance',
    summaryKey: 'studentRequests.mock.wifiBroken',
    submittedAt: '2026-08-06T13:10:00+07:00',
    status: 'pending',
  },
  {
    id: 'YCTP008',
    kind: 'roomCheckout',
    summaryKey: 'studentRequests.mock.checkoutFamily',
    submittedAt: '2026-08-04T15:25:00+07:00',
    status: 'approved',
  },
  {
    id: 'YCBT009',
    kind: 'supportMaintenance',
    summaryKey: 'studentRequests.mock.doorBroken',
    submittedAt: '2026-08-02T09:05:00+07:00',
    status: 'approved',
  },
  {
    id: 'YCTP010',
    kind: 'roomCheckout',
    summaryKey: 'studentRequests.mock.checkoutInternship',
    submittedAt: '2026-07-30T10:30:00+07:00',
    status: 'rejected',
  },
  {
    id: 'YCCP011',
    kind: 'roomTransfer',
    summaryKey: 'studentRequests.mock.transferRoommate',
    submittedAt: '2026-07-28T14:00:00+07:00',
    status: 'pending',
  },
  {
    id: 'YCBT012',
    kind: 'supportMaintenance',
    summaryKey: 'studentRequests.mock.fanBroken',
    submittedAt: '2026-07-25T08:15:00+07:00',
    status: 'approved',
  },
]

const GENERATED_CHECK_IN_REQUESTS: StudentRequest[] = []

export function addMockCheckInMaintenanceRequests(ids: string[]) {
  ids.forEach((id) => {
    if (!GENERATED_CHECK_IN_REQUESTS.some((request) => request.id === id)) {
      GENERATED_CHECK_IN_REQUESTS.push({
        id,
        kind: 'supportMaintenance',
        summaryKey: 'studentRequests.mock.checkInAssetIssue',
        submittedAt: new Date().toISOString(),
        status: 'pending',
      })
    }
  })
}

export function addMockCheckInRoomTransferRequest(): StudentRequest {
  const transferCount = GENERATED_CHECK_IN_REQUESTS.filter(
    (request) => request.kind === 'roomTransfer',
  ).length
  const request: StudentRequest = {
    id: `YCCP-CI-${String(transferCount + 1).padStart(3, '0')}`,
    kind: 'roomTransfer',
    summaryKey: 'studentRequests.mock.checkInRoomTransfer',
    submittedAt: new Date().toISOString(),
    status: 'pending',
  }
  GENERATED_CHECK_IN_REQUESTS.unshift(request)
  return request
}

export function getMockStudentRequests() {
  return [...GENERATED_CHECK_IN_REQUESTS, ...MOCK_STUDENT_REQUESTS]
}
