/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { roomApi, type RoomQuery } from '../api/room.api'
import type { RoomRecord } from '../../../common/types/room.type'

export function useRooms(query: RoomQuery = {}) {
  const { page, size, keyword, buildingId, floorId, status } = query
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await roomApi.getAll({ page, size, keyword, buildingId, floorId, status })
      setRooms(res.content)
      setTotalElements(res.totalElements)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, buildingId, floorId, status])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    roomApi
      .getAll({ page, size, keyword, buildingId, floorId, status })
      .then((res) => {
        if (cancelled) return
        setRooms(res.content)
        setTotalElements(res.totalElements)
        setTotalPages(res.totalPages)
        setError(null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(getErrorMessage(e))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [page, size, keyword, buildingId, floorId, status])

  return { rooms, totalElements, totalPages, isLoading, error, reload: load }
}
