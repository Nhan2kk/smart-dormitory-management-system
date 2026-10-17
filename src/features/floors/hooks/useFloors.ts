/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { floorApi, type FloorQuery } from '../api/floor.api'
import type { FloorRecord } from '../../../common/types'

export function useFloors(query: FloorQuery = {}) {
  const { page, size, keyword, buildingId, status, gender, sortBy, sortDirection } = query
  const [floors, setFloors] = useState<FloorRecord[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await floorApi.getAll({
        page,
        size,
        keyword,
        buildingId,
        status,
        gender: gender || undefined,
        sortBy,
        sortDirection,
      })
      setFloors(res.content)
      setTotalElements(res.totalElements)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, buildingId, status, gender, sortBy, sortDirection])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    floorApi
      .getAll({
        page,
        size,
        keyword,
        buildingId,
        status,
        gender: gender || undefined,
        sortBy,
        sortDirection,
      })
      .then((res) => {
        if (cancelled) return
        setFloors(res.content)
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
  }, [page, size, keyword, buildingId, status, gender, sortBy, sortDirection])

  return { floors, totalElements, totalPages, isLoading, error, reload: load }
}
