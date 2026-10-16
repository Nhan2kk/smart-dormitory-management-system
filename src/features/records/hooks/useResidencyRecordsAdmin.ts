import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { residencyRecordApi, type ResidencyRecordSearchQuery } from '../api/residency-record.api'
import type { ResidencyRecordResponse, ResidencyRecordType } from '../../../common/types'

const RECORD_TYPES: ResidencyRecordType[] = ['new', 'room_transfer', 'checkout']

export function useResidencyRecordsAdmin(query: ResidencyRecordSearchQuery) {
  useReportExportSource('records.list', (page) =>
    residencyRecordApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, recordType, schoolYear } = query
  const [items, setItems] = useState<ResidencyRecordResponse[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState({ all: 0, new: 0, room_transfer: 0, checkout: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, all, ...perType] = await Promise.all([
        residencyRecordApi.search({ page, size, keyword, recordType, schoolYear }),
        residencyRecordApi.search({ page: 0, size: 1, keyword, schoolYear }),
        ...RECORD_TYPES.map((type) =>
          residencyRecordApi.search({ page: 0, size: 1, keyword, recordType: type, schoolYear }),
        ),
      ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      setTotals({
        all: all.totalElements,
        new: perType[0].totalElements,
        room_transfer: perType[1].totalElements,
        checkout: perType[2].totalElements,
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, recordType, schoolYear])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
