import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  supportMaintenanceRequestApi,
  type SupportMaintenanceSearchQuery,
} from '../api/support-maintenance-request.api'
import type { SupportMaintenanceRequest } from '../../../common/types'

export function useSupportMaintenanceRequestsAdmin(query: SupportMaintenanceSearchQuery) {
  const { page, size, keyword, status, priority, issueType, buildingId } = query
  const [items, setItems] = useState<SupportMaintenanceRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, total, pending, approved, rejected] = await Promise.all([
        supportMaintenanceRequestApi.search({
          page,
          size,
          keyword,
          status,
          priority,
          issueType,
          buildingId,
        }),
        supportMaintenanceRequestApi.search({ page: 0, size: 1 }),
        supportMaintenanceRequestApi.search({ page: 0, size: 1, status: 'pending' }),
        supportMaintenanceRequestApi.search({ page: 0, size: 1, status: 'approved' }),
        supportMaintenanceRequestApi.search({ page: 0, size: 1, status: 'rejected' }),
      ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      setTotals({
        total: total.totalElements,
        pending: pending.totalElements,
        approved: approved.totalElements,
        rejected: rejected.totalElements,
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, priority, issueType, buildingId])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
