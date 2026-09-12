import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, Student, StudentQuery } from '../../../common/types'

export const studentApi = {
  async getAll(query: StudentQuery) {
    const response = await httpClient<PaginatedResponse<Student>>(
      '/management/students/searchRequest',
      {
        method: 'POST',
        body: JSON.stringify({
          page: query.page,
          size: query.size,
          keyword: query.keyword.trim() || null,
          faculty: query.faculty || null,
          course: query.course || null,
          roomNumber: query.room || null,
          residencyStatus: query.residencyStatus === 'all' ? null : query.residencyStatus,
        }),
      },
    )

    // Inject residencyStatus based on status for mock presentation
    response.content = response.content.map((student) => {
      let residencyStatus: 'resident' | 'checked_out' | 'pending' = 'resident'
      if (student.status === 'inactive') residencyStatus = 'checked_out'
      if (student.status === 'reserved') residencyStatus = 'pending'

      return {
        ...student,
        residencyStatus,
      }
    })

    // Client-side filter for residencyStatus if needed (since backend doesn't support it yet)
    if (query.residencyStatus !== 'all') {
      response.content = response.content.filter((s) => s.residencyStatus === query.residencyStatus)
      response.totalElements = response.content.length // Update total roughly
    }

    return response
  },

  async getStatistics() {
    return httpClient<{
      totalStudents: number
      maleCount: number
      femaleCount: number
    }>('/management/students/statistics', {
      method: 'GET',
    })
  },
}
