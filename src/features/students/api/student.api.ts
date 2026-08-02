import { ApiError, simulateRequest } from '../../../common/services/api'
import { normalizeText } from '../../../common/utils/text'
import { MOCK_STUDENTS } from '../../../mocks/students.mock'
import type { Student, StudentFilters, StudentInput } from '../../../common/types'
let database = MOCK_STUDENTS.map((student) => ({ ...student }))
export const studentApi = {
  getAll(filters: StudentFilters) {
    return simulateRequest(() =>
      database
        .filter((student) => {
          const keyword = normalizeText(filters.keyword)
          return (
            (!keyword ||
              normalizeText(`${student.studentCode} ${student.fullName} ${student.email}`).includes(
                keyword,
              )) &&
            (filters.status === 'all' || student.status === filters.status) &&
            (!filters.room || student.roomNumber === filters.room)
          )
        })
        .map((student) => ({ ...student })),
    )
  },
  create(input: StudentInput) {
    return simulateRequest(() => {
      if (database.some((item) => item.studentCode === input.studentCode))
        throw new ApiError('students.duplicate')
      const student: Student = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      }
      database = [student, ...database]
      return { ...student }
    })
  },
  update(id: string, input: StudentInput) {
    return simulateRequest(() => {
      if (database.some((item) => item.id !== id && item.studentCode === input.studentCode))
        throw new ApiError('students.duplicate')
      const index = database.findIndex((item) => item.id === id)
      if (index < 0) throw new ApiError('students.notFound')
      database[index] = { ...database[index], ...input }
      return { ...database[index] }
    })
  },
  remove(id: string) {
    return simulateRequest(() => {
      if (!database.some((item) => item.id === id)) throw new ApiError('students.notFound')
      database = database.filter((item) => item.id !== id)
    })
  },
}
