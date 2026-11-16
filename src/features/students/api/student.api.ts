import { httpClient } from '../../../common/services/axios'
import type {
  PaginatedResponse,
  ResidencyStatus,
  Student,
  StudentCreatePayload,
  StudentImportDraft,
  StudentImportResult,
  StudentQuery,
} from '../../../common/types'

/** BE cũ trả "pending" cho sinh viên chưa có phòng → quy về trạng thái mới "Chưa đăng ký KTX". */
function normalizeResidency(student: Student): Student {
  return (student.residencyStatus as string) === 'pending'
    ? { ...student, residencyStatus: 'not_registered' }
    : student
}

export const studentApi = {
  /** Chi tiết đầy đủ (gồm số tài khoản không che, người liên hệ khẩn cấp). */
  async getById(id: string) {
    return normalizeResidency(
      await httpClient<Student>('/management/students/detail', {
        method: 'POST',
        body: JSON.stringify({ id }),
      }),
    )
  },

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
          sortBy: query.sortBy ?? null,
          sortDirection: query.sortDirection ?? null,
        }),
      },
    )

    return { ...response, content: response.content.map(normalizeResidency) }
  },

  /** Thêm thủ công; tài khoản và mật khẩu ban đầu là mã sinh viên. */
  create(student: StudentCreatePayload) {
    return httpClient<Student>('/management/students/create', {
      method: 'POST',
      body: JSON.stringify(student),
    })
  },

  /** Gửi các dòng hợp lệ FE đã đọc từ file; BE trả số dòng đã tạo và lý do dòng bị bỏ qua. */
  importStudents(drafts: StudentImportDraft[]) {
    return httpClient<StudentImportResult>('/management/students/import', {
      method: 'POST',
      body: JSON.stringify({
        rows: drafts.map(({ rowNumber, student }) => ({ rowNumber, student })),
      }),
    })
  },

  /** File Excel toàn bộ sinh viên khớp bộ lọc, tô màu theo sidebar. */
  exportExcel(query: StudentQuery, accentColor: string | null) {
    return httpClient<Blob>('/management/students/export', {
      method: 'POST',
      body: JSON.stringify({
        keyword: query.keyword.trim() || null,
        faculty: query.faculty || null,
        course: query.course || null,
        roomNumber: query.room || null,
        residencyStatus: query.residencyStatus === 'all' ? null : query.residencyStatus,
        sortBy: query.sortBy ?? null,
        sortDirection: query.sortDirection ?? null,
        accentColor,
      }),
      responseType: 'blob',
    })
  },

  /** File mẫu nhập danh sách sinh viên (.xlsx). */
  downloadImportTemplate(accentColor: string | null) {
    return httpClient<Blob>('/management/students/import-template', {
      method: 'POST',
      body: JSON.stringify({ accentColor }),
      responseType: 'blob',
    })
  },

  /** Toàn bộ khoa và khóa đang có trong hồ sơ sinh viên (BE trả đủ, không phân trang). */
  getFilterOptions() {
    return httpClient<{ faculties: string[]; courses: string[] }>(
      '/management/students/filter-options',
      { method: 'POST' },
    )
  },

  async getStatistics() {
    return httpClient<{
      totalStudents: number
      maleCount: number
      femaleCount: number
      /** Số sinh viên theo trạng thái lưu trú; BE cũ chưa có trường này. */
      residencyCounts?: Partial<Record<ResidencyStatus, number>>
    }>('/management/students/statistics', {
      method: 'POST',
    })
  },
}
