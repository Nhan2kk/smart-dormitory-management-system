/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { myRequestsApi } from '../api/my-requests.api'
import type { StudentRequest } from '../../../common/types'

export function useMyRequests() {
  const [requests, setRequests] = useState<StudentRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await myRequestsApi.getMine({ size: 100 })
      setRequests(res.content)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { requests, isLoading, error, reload: load }
}
