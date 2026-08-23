import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { studentApi } from '../api/student.api'
import type { Student, StudentInput, StudentQuery } from '../../../common/types'

export function useStudents(query: StudentQuery) {
  const { page, size, keyword, status, room } = query
  const [students, setStudents] = useState<Student[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadStudents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await studentApi.getAll({ page, size, keyword, status, room })
      setStudents(response.content)
      setTotalElements(response.totalElements)
      setTotalPages(response.totalPages)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [keyword, page, room, size, status])

  useEffect(() => {
    let cancelled = false
    studentApi
      .getAll({ page, size, keyword, status, room })
      .then((response) => {
        if (!cancelled) {
          setStudents(response.content)
          setTotalElements(response.totalElements)
          setTotalPages(response.totalPages)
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
  }, [keyword, page, room, size, status])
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
    totalElements,
    totalPages,
    isLoading,
    error,
    reload: loadStudents,
    createStudent,
    updateStudent,
    deleteStudent,
  }
}
