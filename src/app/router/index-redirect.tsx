import { Navigate } from 'react-router'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'

export function IndexRedirect() {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate replace to={ROUTE_PATHS.login} />
  const target =
    user?.role === 'STUDENT'
      ? ROUTE_PATHS.studentHome
      : user?.role === 'EMPLOYEE'
        ? ROUTE_PATHS.notifications
        : ROUTE_PATHS.dashboard
  return <Navigate replace to={target} />
}
