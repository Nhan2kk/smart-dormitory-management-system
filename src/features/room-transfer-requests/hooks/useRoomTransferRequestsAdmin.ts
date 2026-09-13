/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomTransferRequestApi,
  type RoomTransferSearchQuery,
} from '../api/room-transfer-request.api'
import type { RoomTransferRequest } from '../../../common/types'

export function useRoomTransferRequestsAdmin(query: RoomTransferSearchQuery) {
  const { page, size, keyword, status, currentBuilding, desiredBuilding, fromDate, toDate } = query
  const [items, setItems] = useState<RoomTransferRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState({
    total: 0,
    pending: 0,
    awaiting_settlement: 0,
    approved: 0,
    rejected: 0,
    expired: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, total, pending, awaitingSettlement, approved, rejected, expired] =
        await Promise.all([
          roomTransferRequestApi.search({
            page,
            size,
            keyword,
            status,
            currentBuilding,
            desiredBuilding,
            fromDate,
            toDate,
          }),
          roomTransferRequestApi.search({ page: 0, size: 1 }),
          roomTransferRequestApi.search({ page: 0, size: 1, status: 'pending' }),
          roomTransferRequestApi.search({ page: 0, size: 1, status: 'awaiting_settlement' }),
          roomTransferRequestApi.search({ page: 0, size: 1, status: 'approved' }),
          roomTransferRequestApi.search({ page: 0, size: 1, status: 'rejected' }),
          roomTransferRequestApi.search({ page: 0, size: 1, status: 'expired' }),
        ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      setTotals({
        total: total.totalElements,
        pending: pending.totalElements,
        awaiting_settlement: awaitingSettlement.totalElements,
        approved: approved.totalElements,
        rejected: rejected.totalElements,
        expired: expired.totalElements,
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, currentBuilding, desiredBuilding, fromDate, toDate])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
