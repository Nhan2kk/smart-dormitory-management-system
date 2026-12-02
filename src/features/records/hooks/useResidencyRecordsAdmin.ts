import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { residencyRecordApi, type ResidencyRecordSearchQuery } from '../api/residency-record.api'
import type { ResidencyRecordResponse } from '../../../common/types'

const EMPTY_TOTALS = { all: 0, new: 0, room_transfer: 0, checkout: 0 }

/**
 * Danh sách hồ sơ lưu trú cho BQL: một lần gọi lấy trang dữ liệu, một lần gọi lấy số đếm cho các tab.
 * Số đếm chỉ phụ thuộc từ khóa và niên khóa nên đổi trang hoặc đổi tab không gọi lại.
 */
export function useResidencyRecordsAdmin(query: ResidencyRecordSearchQuery) {
  useReportExportSource('records.list', (page) =>
    residencyRecordApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, recordType, schoolYear, sortBy, sortDirection } = query
  const [items, setItems] = useState<ResidencyRecordResponse[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState(EMPTY_TOTALS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPage = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await residencyRecordApi.search({
        page,
        size,
        keyword,
        recordType,
        schoolYear,
        sortBy,
        sortDirection,
      })
      setItems(result.content)
      setTotalElements(result.totalElements)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, recordType, schoolYear, sortBy, sortDirection])

  const loadTotals = useCallback(async () => {
    try {
      const summary = await residencyRecordApi.summary({ keyword, schoolYear })
      setTotals({
        all: summary.all,
        new: summary.created,
        room_transfer: summary.roomTransfer,
        checkout: summary.checkout,
      })
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }, [keyword, schoolYear])

  // Gọi sau một nhịp: không setState đồng bộ trong effect, và bỏ lần gọi thừa khi bộ lọc đổi liên tục.
  useEffect(() => {
    const timer = window.setTimeout(() => void loadPage(), 0)
    return () => window.clearTimeout(timer)
  }, [loadPage])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadTotals(), 0)
    return () => window.clearTimeout(timer)
  }, [loadTotals])

  const reload = useCallback(async () => {
    await Promise.all([loadPage(), loadTotals()])
  }, [loadPage, loadTotals])

  return { items, totalElements, totalPages, totals, isLoading, error, reload }
}
