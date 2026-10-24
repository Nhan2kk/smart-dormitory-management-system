import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomCheckoutRequestApi,
  type RoomCheckoutSearchQuery,
} from '../api/room-checkout-request.api'
import type { RoomCheckoutRequest } from '../../../common/types'
import { CHECKOUT_STATUS_VALUES } from '../constants'

export function useRoomCheckoutRequestsAdmin(query: RoomCheckoutSearchQuery) {
  useReportExportSource('room-checkout-requests.list', (page) =>
    roomCheckoutRequestApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, status, building, room, requestType } = query
  const [items, setItems] = useState<RoomCheckoutRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState<Record<string, number>>({ total: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, ...counts] = await Promise.all([
        roomCheckoutRequestApi.search({ page, size, keyword, status, building, room, requestType }),
        roomCheckoutRequestApi.search({ page: 0, size: 1 }),
        ...CHECKOUT_STATUS_VALUES.map((value) =>
          roomCheckoutRequestApi.search({ page: 0, size: 1, status: value }),
        ),
      ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      const [all, ...byStatus] = counts
      setTotals({
        total: all.totalElements,
        ...Object.fromEntries(
          CHECKOUT_STATUS_VALUES.map((value, index) => [value, byStatus[index].totalElements]),
        ),
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, building, room, requestType])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
