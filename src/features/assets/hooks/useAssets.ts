/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { assetApi, type AssetQuery } from '../api/asset.api'
import type { AssetRecord } from '../../../common/types/asset.type'

export function useAssets(query: AssetQuery = {}) {
  const { page, size, keyword, buildingId, floorId, roomId, type, condition, status } = query
  const [assets, setAssets] = useState<AssetRecord[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await assetApi.getAll({
        page,
        size,
        keyword,
        buildingId,
        floorId,
        roomId,
        type,
        condition,
        status,
      })
      setAssets(res.content)
      setTotalElements(res.totalElements)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, buildingId, floorId, roomId, type, condition, status])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    assetApi
      .getAll({ page, size, keyword, buildingId, floorId, roomId, type, condition, status })
      .then((res) => {
        if (cancelled) return
        setAssets(res.content)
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
  }, [page, size, keyword, buildingId, floorId, roomId, type, condition, status])

  return { assets, totalElements, totalPages, isLoading, error, reload: load }
}
