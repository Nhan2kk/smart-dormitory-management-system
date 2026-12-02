import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'

export type Employee = {
  id: string
  employeeCode: string
  username: string
  fullName: string
  email: string | null
  phone: string | null
  position: string
  department: string | null
  role: 'ADMIN' | 'EMPLOYEE'
  status: 'active' | 'inactive'
  active: boolean
  gender: string | null
  birthDate: string | null
  hiredDate: string | null
  address: string | null
  buildings: { id: string; name: string }[]
  createdAt: string
  lastLoginAt: string | null
}
/**
 * Họ tên và vai trò; mã nhân viên (cũng là tên đăng nhập) chỉ gửi khi thêm mới, để trống thì hệ thống tự sinh.
 */
export type EmployeeRequest = Pick<Employee, 'fullName' | 'role'> & {
  employeeCode?: string
  /** Phòng ban; để trống khi sửa thì xoá phòng ban hiện có. */
  department?: string
}
export type EmployeeStatistics = {
  total: number
  active: number
  inactive: number
}
export type EmployeeCreated = { employee: Employee; temporaryPassword: string | null }
export type EmployeeSearch = {
  page: number
  size: number
  keyword: string
  status: string
  role: string
  buildingId: string
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}
class EmployeeApi {
  private post<T>(path: string, body?: unknown): Promise<T> {
    return httpClient<T>(`/management/employees${path}`, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }
  search(query: EmployeeSearch) {
    return this.post<PaginatedResponse<Employee>>('/search', query)
  }
  statistics() {
    return this.post<EmployeeStatistics>('/statistics')
  }
  detail(id: string) {
    return this.post<{ employee: Employee; permissions: string[] }>('/detail', { id })
  }
  create(data: EmployeeRequest) {
    return this.post<EmployeeCreated>('/create', data)
  }
  update(id: string, data: EmployeeRequest) {
    return this.post<Employee>('/update', { id, data })
  }
  status(id: string, status: string, reason: string) {
    return this.post<Employee>('/status', { id, status, reason })
  }
  resetPassword(id: string) {
    return this.post<EmployeeCreated>('/reset-password', { id })
  }
  remove(id: string) {
    return this.post<void>('/delete', { id })
  }
}
export const employeeApi = new EmployeeApi()
