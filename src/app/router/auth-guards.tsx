import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'
import { hasPermission } from '../../common/utils/permission'

export function RequireAuth() {
  const { isAuthenticated } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location }} to={ROUTE_PATHS.login} />
  }

  return <Outlet />
}

export function RedirectIfAuth() {
  const { isAuthenticated, user } = useAuthStore()

  if (isAuthenticated) {
    const target =
      user?.role === 'STUDENT'
        ? ROUTE_PATHS.studentHome
        : user?.role === 'EMPLOYEE'
          ? ROUTE_PATHS.notifications
          : ROUTE_PATHS.dashboard
    return <Navigate replace to={target} />
  }

  return <Outlet />
}

export function RequireRole({ allowed }: { allowed: string[] }) {
  const { user } = useAuthStore()

  if (!user || !allowed.includes(user.role)) {
    const fallback =
      user?.role === 'STUDENT'
        ? ROUTE_PATHS.studentHome
        : user?.role === 'EMPLOYEE'
          ? ROUTE_PATHS.notifications
          : ROUTE_PATHS.dashboard
    return <Navigate replace to={fallback} />
  }

  return <Outlet />
}

export function RequirePermission({ permission }: { permission: string }) {
  const { user } = useAuthStore()

  if (!hasPermission(user, permission)) {
    return <Navigate replace to={ROUTE_PATHS.forbidden} />
  }

  return <Outlet />
}

export function RequireAnyPermission({ permissions }: { permissions: string[] }) {
  const { user } = useAuthStore()

  if (!permissions.some((permission) => hasPermission(user, permission))) {
    return <Navigate replace to={ROUTE_PATHS.forbidden} />
  }

  return <Outlet />
}
