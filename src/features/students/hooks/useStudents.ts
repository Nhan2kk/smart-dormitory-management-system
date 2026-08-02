import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { studentApi } from '../api/student.api'
import type { Student, StudentFilters, StudentInput } from '../../../common/types'
export function useStudents(filters: StudentFilters) {
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadStudents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setStudents(await studentApi.getAll(filters))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [filters])
  useEffect(() => {
    let cancelled = false
    studentApi
      .getAll(filters)
      .then((data) => {
        if (!cancelled) {
          setStudents(data)
          setError(null)
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [filters])
  const createStudent = async (input: StudentInput) => {
    await studentApi.create(input)
    await loadStudents()
  }
  const updateStudent = async (id: string, input: StudentInput) => {
    await studentApi.update(id, input)
    await loadStudents()
  }
  const deleteStudent = async (id: string) => {
    await studentApi.remove(id)
    await loadStudents()
  }
  return {
    students,
    isLoading,
    error,
    reload: loadStudents,
    createStudent,
    updateStudent,
    deleteStudent,
  }
}
