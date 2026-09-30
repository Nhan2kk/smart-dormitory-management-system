/*eslint-disable */

import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { buildingApi, type BuildingQuery } from '../api/building.api'
import type { BuildingRecord } from '../../../common/types'

export function useBuildings(query: BuildingQuery = {}) {
  const { page, size, keyword, status, sortBy, sortDirection } = query
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await buildingApi.getAll({ page, size, keyword, status, sortBy, sortDirection })
      setBuildings(res.content)
      setTotalElements(res.totalElements)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, sortBy, sortDirection])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    buildingApi
      .getAll({ page, size, keyword, status, sortBy, sortDirection })
      .then((res) => {
        if (cancelled) return
        setBuildings(res.content)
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
  }, [page, size, keyword, status, sortBy, sortDirection])

  return { buildings, totalElements, totalPages, isLoading, error, reload: load }
}
