import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomTransferRequestApi,
  type RoomTransferSearchQuery,
} from '../api/room-transfer-request.api'
import type { RoomTransferRequest, RoomTransferRequestStatus } from '../../../common/types'

export const TRANSFER_STATUS_VALUES: RoomTransferRequestStatus[] = [
  'pending',
  'inspection_scheduled',
  'inspected',
  'awaiting_settlement',
  'approved',
  'rejected',
  'expired',
]

/** Danh sách yêu cầu chuyển phòng (quản lý); chưa gọi API khi `enabled` là false (đang chờ bộ lọc mặc định). */
export function useRoomTransferRequestsAdmin(query: RoomTransferSearchQuery, enabled = true) {
  useReportExportSource('room-transfer-requests.list', (page) =>
    roomTransferRequestApi.search({ ...query, page, size: 100 }),
  )
  const {
    page,
    size,
    keyword,
    status,
    currentBuilding,
    desiredBuilding,
    fromDate,
    toDate,
    sortBy,
    sortDirection,
  } = query
  const [items, setItems] = useState<RoomTransferRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const requestSequence = useRef(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sequence = ++requestSequence.current
    setIsLoading(true)
    setError(null)
    try {
      const pageResult = await roomTransferRequestApi.search({
        page,
        size,
        keyword,
        status,
        currentBuilding,
        desiredBuilding,
        fromDate,
        toDate,
        sortBy,
        sortDirection,
      })
      if (sequence !== requestSequence.current) return
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
    } catch (e) {
      if (sequence === requestSequence.current) setError(getErrorMessage(e))
    } finally {
      if (sequence === requestSequence.current) setIsLoading(false)
    }
  }, [
    page,
    size,
    keyword,
    status,
    currentBuilding,
    desiredBuilding,
    fromDate,
    toDate,
    sortBy,
    sortDirection,
  ])

  useEffect(() => {
    if (!enabled) return
    void load()
    return () => {
      requestSequence.current += 1
    }
  }, [enabled, load])

  return { items, totalElements, totalPages, isLoading, error, reload: load }
}
