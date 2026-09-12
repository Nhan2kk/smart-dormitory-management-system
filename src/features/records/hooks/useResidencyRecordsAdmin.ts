/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { residencyRecordApi, type ResidencyRecordSearchQuery } from '../api/residency-record.api'
import type { ResidencyRecordResponse, ResidencyRecordType } from '../../../common/types'

const RECORD_TYPES: ResidencyRecordType[] = ['new', 'room_transfer', 'checkout']

export function useResidencyRecordsAdmin(query: ResidencyRecordSearchQuery) {
  const { page, size, studentId, recordType } = query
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
        residencyRecordApi.search({ page, size, studentId, recordType }),
        residencyRecordApi.search({ page: 0, size: 1, studentId }),
        ...RECORD_TYPES.map((type) =>
          residencyRecordApi.search({ page: 0, size: 1, studentId, recordType: type }),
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
  }, [page, size, studentId, recordType])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
