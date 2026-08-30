import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, Student, StudentQuery } from '../../../common/types'

export const studentApi = {
  async getAll(query: StudentQuery) {
    const response = await httpClient<PaginatedResponse<Student>>('/students/searchRequest', {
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
    })

    return response
  },

  async getStatistics() {
    return httpClient<{
      totalStudents: number
      maleCount: number
      femaleCount: number
    }>('/students/statistics', {
      method: 'GET',
    })
  },
}
