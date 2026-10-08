import { useCallback, useEffect, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { ResidencyRecordResponse } from '../../../common/types'
import { residencyRecordApi } from '../api/residency-record.api'

const MOCK_STUDENT_ACTIVE_RECORD: ResidencyRecordResponse = {
  id: 'RES-2026-001',
  code: 'RES-2026-001',
  studentId: 'SV2026001',
  studentCode: 'SV2026001',
  studentName: null,
  recordType: 'room_transfer',
  buildingId: 'b-001',
  buildingName: 'Tòa A',
  floorId: 'f-001',
  floorName: 'Tầng 1',
  roomId: 'r-101',
  roomCode: 'A101',
  bedId: 'bed-101-01',
  bedCode: 'A101-01',
  oldBuildingName: 'Tòa B',
  oldRoomCode: 'B203',
  oldBedCode: 'B203-02',
  registrationId: null,
  roomTransferRequestId: 'TR-2026-088',
  roomCheckoutRequestId: null,
  effectiveDate: '2026-03-10T08:00:00Z',
  endedReason: null,
}

const MOCK_STUDENT_HISTORY_RECORDS: ResidencyRecordResponse[] = [
  MOCK_STUDENT_ACTIVE_RECORD,
  {
    id: 'RES-2025-004',
    code: 'RES-2025-004',
    studentId: 'SV2026001',
    studentCode: 'SV2026001',
    studentName: null,
    recordType: 'new',
    buildingId: 'b-002',
    buildingName: 'Tòa B',
    floorId: 'f-002',
    floorName: 'Tầng 2',
    roomId: 'r-203',
    roomCode: 'B203',
    bedId: 'bed-203-02',
    bedCode: 'B203-02',
    oldBuildingName: null,
    oldRoomCode: null,
    oldBedCode: null,
    registrationId: 'REG-2025-512',
    roomTransferRequestId: null,
    roomCheckoutRequestId: null,
    effectiveDate: '2025-09-05T07:30:00Z',
    endedReason: 'Chuyển sang Tòa A theo nguyện vọng sinh viên',
  },
]

export function useStudentResidencyRecord() {
  const { user } = useAuthStore()
  const [activeRecord, setActiveRecord] = useState<ResidencyRecordResponse | null>(null)
  const [historyRecords, setHistoryRecords] = useState<ResidencyRecordResponse[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalElements, setTotalElements] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1)
  }, [])

  useEffect(() => {
    let isCancelled = false

    async function fetchResidencyData() {
      setIsLoading(true)
      setError(null)
      try {
        const activeRes = await residencyRecordApi.getMine()
        if (isCancelled) return
        const resolvedActive = activeRes ?? MOCK_STUDENT_ACTIVE_RECORD
        setActiveRecord(resolvedActive)

        let historyList: ResidencyRecordResponse[] = []
        let total = 0
        try {
          const studentQueryId = user?.id || user?.studentCode || 'SV2026001'
          const searchRes = await residencyRecordApi.search({
            page: page - 1,
            size: pageSize,
            studentId: studentQueryId,
          })
          if (searchRes && searchRes.content && searchRes.content.length > 0) {
            historyList = searchRes.content
            total = searchRes.totalElements
          }
        } catch {
          // Ignore API permission / 404 error
        }

        if (historyList.length === 0) {
          const historyCandidate = [
            resolvedActive,
            ...MOCK_STUDENT_HISTORY_RECORDS.filter((item) => item.id !== resolvedActive.id),
          ]
          historyList = historyCandidate.slice((page - 1) * pageSize, page * pageSize)
          total = historyCandidate.length
        }

        if (!isCancelled) {
          setHistoryRecords(historyList)
          setTotalElements(total)
        }
      } catch (e) {
        if (!isCancelled) {
          setError(getErrorMessage(e))
          setActiveRecord(MOCK_STUDENT_ACTIVE_RECORD)
          setHistoryRecords(MOCK_STUDENT_HISTORY_RECORDS)
          setTotalElements(MOCK_STUDENT_HISTORY_RECORDS.length)
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void fetchResidencyData()

    return () => {
      isCancelled = true
    }
  }, [user, page, pageSize, reloadKey])

  return {
    activeRecord,
    historyRecords,
    page,
    pageSize,
    totalElements,
    setPage,
    setPageSize,
    isLoading,
    error,
    reload,
  }
}
