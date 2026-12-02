import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  supportMaintenanceRequestApi,
  type SupportMaintenanceSearchQuery,
} from '../api/support-maintenance-request.api'
import type { SupportMaintenanceRequest } from '../../../common/types'

export function useSupportMaintenanceRequestsAdmin(query: SupportMaintenanceSearchQuery) {
  useReportExportSource('support-maintenance.list', (page) =>
    supportMaintenanceRequestApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, status, priority, issueType, buildingId, sortBy, sortDirection } =
    query
  const [items, setItems] = useState<SupportMaintenanceRequest[]>([])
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
      const pageResult = await supportMaintenanceRequestApi.search({
        page,
        size,
        keyword,
        status,
        priority,
        issueType,
        buildingId,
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
  }, [page, size, keyword, status, priority, issueType, buildingId, sortBy, sortDirection])

  useEffect(() => {
    void load()
    return () => {
      requestSequence.current += 1
    }
  }, [load])

  return { items, totalElements, totalPages, isLoading, error, reload: load }
}
