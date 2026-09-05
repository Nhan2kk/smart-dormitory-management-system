export type AccessStatus = 'active' | 'disabled'
export type AccessRoleKey = 'staff' | 'student' | 'administrator' | 'accountant' | 'security'

export type SystemPermission = {
  id: string
  group: string
  nameKey: string
  descriptionKey: string
}

export type AccessRole = {
  id: string
  key: AccessRoleKey
  descriptionKey: string
  permissionIds: string[]
  status: AccessStatus
  updatedAt: string
  updatedBy: string
}

export type AccessUser = {
  id: string
  code: string
  fullName: string
  email: string
  roleId: string
  permissionIds: string[]
  status: AccessStatus
  updatedAt: string
  updatedBy: string
}
