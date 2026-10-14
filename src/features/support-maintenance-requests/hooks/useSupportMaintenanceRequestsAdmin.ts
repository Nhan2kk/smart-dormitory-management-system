import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  supportMaintenanceRequestApi,
  type SupportMaintenanceSearchQuery,
} from '../api/support-maintenance-request.api'
import type { SupportMaintenanceRequest } from '../../../common/types'

const STATUSES = ['pending', 'received', 'repaired', 'completed', 'reopened', 'rejected'] as const

export function useSupportMaintenanceRequestsAdmin(query: SupportMaintenanceSearchQuery) {
  useReportExportSource('support-maintenance.list', (page) =>
    supportMaintenanceRequestApi.search({ ...query, page, size: 200 }),
  )
  const { page, size, keyword, status, priority, issueType, buildingId } = query
  const [items, setItems] = useState<SupportMaintenanceRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState<Record<'total' | (typeof STATUSES)[number], number>>({
    total: 0,
    pending: 0,
    received: 0,
    repaired: 0,
    completed: 0,
    reopened: 0,
    rejected: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, total, ...perStatus] = await Promise.all([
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
        ...STATUSES.map((value) =>
          supportMaintenanceRequestApi.search({ page: 0, size: 1, status: value }),
        ),
      ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      setTotals({
        total: total.totalElements,
        ...Object.fromEntries(
          STATUSES.map((value, index) => [value, perStatus[index].totalElements]),
        ),
      } as Record<'total' | (typeof STATUSES)[number], number>)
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
