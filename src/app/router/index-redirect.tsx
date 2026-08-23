import { Navigate } from 'react-router'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'

export function IndexRedirect() {
  const { isAuthenticated } = useAuthStore()
  return <Navigate replace to={isAuthenticated ? ROUTE_PATHS.dashboard : ROUTE_PATHS.login} />
}
