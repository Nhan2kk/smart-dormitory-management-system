import type { ReactNode } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { hasPermission } from '../../utils/permission'

type PermissionGateProps = {
  permission: string
  children: ReactNode
  fallback?: ReactNode
}

export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
  const { user } = useAuthStore()
  return hasPermission(user, permission) ? children : fallback
}
