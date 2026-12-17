import { useCallback, useEffect, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { DataTableSort, ResidencyRecordResponse, ResidencyStatus } from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { getStudentProfile } from '../../profile/api/profile.api'
import { residencyRecordApi } from '../api/residency-record.api'

export function useStudentResidencyRecord() {
  const { user } = useAuthStore()
  const [activeRecord, setActiveRecord] = useState<ResidencyRecordResponse | null>(null)
  const [residencyStatus, setResidencyStatus] = useState<ResidencyStatus | null>(null)
  const [historyRecords, setHistoryRecords] = useState<ResidencyRecordResponse[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalElements, setTotalElements] = useState(0)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1)
  }, [])

  useEffect(() => {
    let isCancelled = false

    async function fetchResidencyData() {
      setIsLoading(true)
      setError(null)
      try {
        // Trạng thái lưu trú chỉ bổ sung: lỗi thì vẫn hiện hồ sơ, chỉ không có nhãn.
        const [activeRes, status] = await Promise.all([
          residencyRecordApi.getMine(),
          getStudentProfile()
            .then((profile) => profile.residencyStatus ?? null)
            .catch(() => null),
        ])
        if (isCancelled) return
        setActiveRecord(activeRes)
        setResidencyStatus(status)

        let historyList: ResidencyRecordResponse[] = []
        let total = 0
        try {
          const studentQueryId = user?.id || user?.studentCode
          if (studentQueryId) {
            const searchRes = await residencyRecordApi.search({
              page: page - 1,
              size: pageSize,
              studentId: studentQueryId,
              ...sortQuery(sort),
            })
            if (searchRes && searchRes.content && searchRes.content.length > 0) {
              historyList = searchRes.content
              total = searchRes.totalElements
            }
          }
        } catch {
          // Ignore API permission / 404 error
        }

        if (historyList.length === 0 && activeRes) {
          historyList = [activeRes]
          total = 1
        }

        if (!isCancelled) {
          setHistoryRecords(historyList)
          setTotalElements(total)
        }
      } catch (e) {
        if (!isCancelled) {
          setError(getErrorMessage(e))
          setActiveRecord(null)
          setHistoryRecords([])
          setTotalElements(0)
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
          setHasLoaded(true)
        }
      }
    }

    void fetchResidencyData()

    return () => {
      isCancelled = true
    }
  }, [user, page, pageSize, sort, reloadKey])

  return {
    activeRecord,
    residencyStatus,
    historyRecords,
    page,
    pageSize,
    totalElements,
    sort,
    setSort,
    setPage,
    setPageSize,
    isLoading,
    hasLoaded,
    error,
    reload,
  }
}
