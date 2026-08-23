import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'

export function RequireAuth() {
  const { isAuthenticated } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location }} to={ROUTE_PATHS.login} />
  }

  return <Outlet />
}

export function RedirectIfAuth() {
  const { isAuthenticated } = useAuthStore()

  if (isAuthenticated) {
    return <Navigate replace to={ROUTE_PATHS.dashboard} />
  }

  return <Outlet />
}
