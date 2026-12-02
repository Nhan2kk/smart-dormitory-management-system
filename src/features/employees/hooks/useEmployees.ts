import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  employeeApi,
  type Employee,
  type EmployeeSearch,
  type EmployeeStatistics,
} from '../api/employee.api'

export function useEmployees(query: EmployeeSearch) {
  const { page, size, keyword, status, role, buildingId, sortBy, sortDirection } = query
  const { t } = useTranslation()
  const { notify } = useAppStore(),
    [revision, setRevision] = useState(0)
  const [employees, setEmployees] = useState<Employee[]>([]),
    [statistics, setStatistics] = useState<EmployeeStatistics | null>(null)
  const [total, setTotal] = useState(0)
  const [settledRequest, setSettledRequest] = useState<string | null>(null)
  const requestKey = JSON.stringify([
    page,
    size,
    keyword,
    status,
    role,
    buildingId,
    sortBy,
    sortDirection,
    revision,
  ])
  const loading = settledRequest !== requestKey
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    let active = true
    void Promise.all([
      employeeApi.search({ page, size, keyword, status, role, buildingId, sortBy, sortDirection }),
      employeeApi.statistics(),
    ])
      .then(([result, stats]) => {
        if (active) {
          setEmployees(result.content)
          setTotal(result.totalElements)
          setStatistics(stats)
        }
      })
      .catch((error) => {
        if (active) notify(t(getErrorMessage(error)), 'error')
      })
      .finally(() => {
        if (active) setSettledRequest(requestKey)
      })
    return () => {
      active = false
    }
  }, [page, size, keyword, status, role, buildingId, sortBy, sortDirection, requestKey, notify, t])
  return { employees, total, statistics, loading, reload }
}
