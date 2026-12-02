import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomCheckoutRequestApi,
  type RoomCheckoutSearchQuery,
} from '../api/room-checkout-request.api'
import type { RoomCheckoutRequest } from '../../../common/types'

export function useRoomCheckoutRequestsAdmin(query: RoomCheckoutSearchQuery) {
  useReportExportSource('room-checkout-requests.list', (page) =>
    roomCheckoutRequestApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, status, building, room, requestType, sortBy, sortDirection } = query
  const [items, setItems] = useState<RoomCheckoutRequest[]>([])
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
      const pageResult = await roomCheckoutRequestApi.search({
        page,
        size,
        keyword,
        status,
        building,
        room,
        requestType,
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
  }, [page, size, keyword, status, building, room, requestType, sortBy, sortDirection])

  useEffect(() => {
    void load()
    return () => {
      requestSequence.current += 1
    }
  }, [load])

  return { items, totalElements, totalPages, isLoading, error, reload: load }
}
