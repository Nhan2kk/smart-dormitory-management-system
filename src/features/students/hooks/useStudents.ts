import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import { studentApi } from '../api/student.api'
import type { Student, StudentQuery } from '../../../common/types'

export function useStudents(query: StudentQuery) {
  useReportExportSource('management-students', (page) =>
    studentApi.getAll({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, faculty, course, room, residencyStatus, sortBy, sortDirection } =
    query
  const [students, setStudents] = useState<Student[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStudents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await studentApi.getAll({
        page,
        size,
        keyword,
        faculty,
        course,
        room,
        residencyStatus,
        sortBy,
        sortDirection,
      })
      setStudents(response.content)
      setTotalElements(response.totalElements)
      setTotalPages(response.totalPages)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [keyword, page, faculty, course, room, size, residencyStatus, sortBy, sortDirection])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    studentApi
      .getAll({
        page,
        size,
        keyword,
        faculty,
        course,
        room,
        residencyStatus,
        sortBy,
        sortDirection,
      })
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
  }, [keyword, page, faculty, course, room, size, residencyStatus, sortBy, sortDirection])

  return {
    students,
    totalElements,
    totalPages,
    isLoading,
    error,
    reload: loadStudents,
  }
}

export function useStudentStats() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof studentApi.getStatistics>>>({
    totalStudents: 0,
    maleCount: 0,
    femaleCount: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await studentApi.getStatistics()
      setStats(response)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  return {
    ...stats,
    isLoading,
    error,
    reload: loadStats,
  }
}
