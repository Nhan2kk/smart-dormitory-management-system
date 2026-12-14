import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  supportMaintenanceRequestApi,
  type SupportMaintenanceSearchQuery,
} from '../api/support-maintenance-request.api'
import type { SupportMaintenanceRequest } from '../../../common/types'

/** Danh sách yêu cầu sửa chữa (quản lý); chưa gọi API khi `enabled` là false (đang chờ bộ lọc mặc định). */
export function useSupportMaintenanceRequestsAdmin(
  query: SupportMaintenanceSearchQuery,
  enabled = true,
) {
  useReportExportSource('support-maintenance.list', (page) =>
    supportMaintenanceRequestApi.search({ ...query, page, size: 100 }),
  )
  const {
    page,
    size,
    keyword,
    status,
    priority,
    issueType,
    buildingId,
    stayTermId,
    sortBy,
    sortDirection,
  } = query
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
        stayTermId,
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
  }, [
    page,
    size,
    keyword,
    status,
    priority,
    issueType,
    buildingId,
    stayTermId,
    sortBy,
    sortDirection,
  ])

  useEffect(() => {
    if (!enabled) return
    void load()
    return () => {
      requestSequence.current += 1
    }
  }, [enabled, load])

  return { items, totalElements, totalPages, isLoading, error, reload: load }
}
