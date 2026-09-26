/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomCheckoutRequestApi,
  type RoomCheckoutSearchQuery,
} from '../api/room-checkout-request.api'
import type { RoomCheckoutRequest } from '../../../common/types'

export function useRoomCheckoutRequestsAdmin(query: RoomCheckoutSearchQuery) {
  const { page, size, keyword, status, building, room } = query
  const [items, setItems] = useState<RoomCheckoutRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState({
    total: 0,
    pending: 0,
    awaiting_settlement: 0,
    approved: 0,
    rejected: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, total, pending, awaitingSettlement, approved, rejected] =
        await Promise.all([
          roomCheckoutRequestApi.search({ page, size, keyword, status, building, room }),
          roomCheckoutRequestApi.search({ page: 0, size: 1 }),
          roomCheckoutRequestApi.search({ page: 0, size: 1, status: 'pending' }),
          roomCheckoutRequestApi.search({ page: 0, size: 1, status: 'awaiting_settlement' }),
          roomCheckoutRequestApi.search({ page: 0, size: 1, status: 'approved' }),
          roomCheckoutRequestApi.search({ page: 0, size: 1, status: 'rejected' }),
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
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, building, room])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
