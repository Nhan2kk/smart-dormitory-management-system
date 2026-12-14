import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { billApi, type BillSearchQuery } from '../api/bill.api'
import type { Bill } from '../../../common/types'

/** Danh sách hóa đơn sinh viên (quản lý); chưa gọi API khi `enabled` là false (tab ẩn hoặc chờ bộ lọc mặc định). */
export function useBillsAdmin(query: BillSearchQuery, enabled = true) {
  useReportExportSource('payments.bills', (page) => billApi.search({ ...query, page, size: 100 }))
  const { page, size, keyword, status, billType, studentId, stayTermId, sortBy, sortDirection } =
    query
  const [items, setItems] = useState<Bill[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await billApi.search({
        page,
        size,
        keyword,
        status,
        billType,
        studentId,
        stayTermId,
        sortBy,
        sortDirection,
      })
      setItems(res.content)
      setTotalElements(res.totalElements)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, billType, studentId, stayTermId, sortBy, sortDirection])

  useEffect(() => {
    if (!enabled) return
    void load()
  }, [enabled, load])

  return { items, totalElements, totalPages, isLoading, error, reload: load }
}
