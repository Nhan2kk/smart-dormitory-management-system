import type { AuthUser, SidebarNavigationItem } from '../types'

export function hasPermission(user: AuthUser | null, permission?: string): boolean {
  if (!user) return false
  if (user.role === 'ADMIN') return true
  if (!permission) return true
  return (user.permissions ?? []).includes(permission)
}

export function filterNavigationByPermission(
  items: SidebarNavigationItem[],
  user: AuthUser | null,
): SidebarNavigationItem[] {
  return items.flatMap((item) => {
    const children = item.children ? filterNavigationByPermission(item.children, user) : undefined
    const visible = item.children
      ? Boolean(children?.length)
      : item.anyPermissions
        ? item.anyPermissions.some((permission) => hasPermission(user, permission))
        : hasPermission(user, item.permission)
    return visible ? [{ ...item, children }] : []
  })
}
