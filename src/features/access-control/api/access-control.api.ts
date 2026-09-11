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
  getPermissions: () => httpClient<PermissionDto[]>(`${BASE_PATH}/permissions`),
  getRoles: () => httpClient<RoleAccessDto[]>(`${BASE_PATH}/roles`),
  getUsers: () => httpClient<UserAccessDto[]>(`${BASE_PATH}/users`),
  updateRolePermissions(role: UserRole, permissionCodes: string[]) {
    return httpClient<RoleAccessDto>(`${BASE_PATH}/roles/${role}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissionCodes }),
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
}
