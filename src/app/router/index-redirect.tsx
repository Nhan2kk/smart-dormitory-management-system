import { Navigate } from 'react-router'
import { ROUTE_PATHS } from './route.constants'

export function IndexRedirect() {
  return <Navigate to={ROUTE_PATHS.dashboard} replace />
}
