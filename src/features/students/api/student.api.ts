import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse, Student, StudentInput, StudentQuery } from '../../../common/types'

export const studentApi = {
  getAll(query: StudentQuery) {
    return httpClient<PaginatedResponse<Student>>('/students/searchRequest', {
      method: 'POST',
      body: JSON.stringify({
        page: query.page,
        size: query.size,
        keyword: query.keyword.trim() || null,
        status: query.status === 'all' ? null : query.status,
        roomNumber: query.room || null,
      }),
    })
  },
  create(input: StudentInput) {
    return httpClient<Student>('/students', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  update(id: string, input: StudentInput) {
    return httpClient<Student>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    })
  },
  remove(id: string) {
    return httpClient<void>(`/students/${id}`, { method: 'DELETE' })
  },
}
