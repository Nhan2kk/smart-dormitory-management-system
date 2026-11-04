import type { AuditLogDto } from '../../audit-logs/api/audit-log.api'
import { httpClient } from '../../../common/services/axios'
import type { UserRole } from '../../../common/types'

export type PermissionDto = {
  code: string
  group: string
  name: string
  description: string
}

export type RoleAccessDto = {
  role: UserRole
  name: string
  permissionCodes: string[]
  availablePermissionCodes: string[]
  editable: boolean
}

export type UserAccessDto = {
  id: string
  username: string
  fullName: string
  email: string | null
  role: UserRole
  active: boolean
  permissionCodes: string[]
  createdAt: string
}

const BASE_PATH = '/management/access-control'

export const accessControlApi = {
  getAuditLogs: () =>
    httpClient<AuditLogDto[]>(`${BASE_PATH}/audit-logs/search`, { method: 'POST' }),
  getPermissions: () =>
    httpClient<PermissionDto[]>(`${BASE_PATH}/permissions/search`, { method: 'POST' }),
  getRoles: () => httpClient<RoleAccessDto[]>(`${BASE_PATH}/roles/search`, { method: 'POST' }),
  getStudentUsers: () =>
    httpClient<UserAccessDto[]>(`${BASE_PATH}/users/students/search`, { method: 'POST' }),
  getEmployeeUsers: () =>
    httpClient<UserAccessDto[]>(`${BASE_PATH}/users/employees/search`, { method: 'POST' }),
  /** applyToUsers=false (EMPLOYEE only): newly enabled permissions are not given to anyone yet. */
  updateRolePermissions(role: UserRole, permissionCodes: string[], applyToUsers = true) {
    return httpClient<RoleAccessDto>(`${BASE_PATH}/roles/${role}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissionCodes, applyToUsers }),
    })
  },

  updateUserRole(id: string, role: UserRole) {
    return httpClient<UserAccessDto>(`${BASE_PATH}/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    })
  },

  updateUserStatus(id: string, active: boolean) {
    return httpClient<UserAccessDto>(`${BASE_PATH}/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    })
  },

  updateEmployeePermissions(id: string, permissionCodes: string[]) {
    return httpClient<UserAccessDto>(`${BASE_PATH}/users/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissionCodes }),
    })
  },
}
