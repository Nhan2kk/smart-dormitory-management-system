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
  const { page, size, keyword, status, role, buildingId } = query
  const { t } = useTranslation()
  const { notify } = useAppStore(),
    [revision, setRevision] = useState(0)
  const [employees, setEmployees] = useState<Employee[]>([]),
    [statistics, setStatistics] = useState<EmployeeStatistics | null>(null)
  const [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true)
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    let active = true
    void Promise.all([
      employeeApi.search({ page, size, keyword, status, role, buildingId }),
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
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, size, keyword, status, role, buildingId, revision, notify, t])
  return { employees, total, statistics, loading, reload }
}
