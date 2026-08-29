import type { RouteObject } from 'react-router'
import { DashboardPage } from '../../features/dashboard'
import { StudentList } from '../../features/students'
import { LoginPage } from '../../features/auth'
import { DashboardLayout } from '../../common/layouts/DashboardLayout'
import { IndexRedirect } from './index-redirect'
import { NotFoundPage } from './not-found.page'
import { ComingSoonPage } from './coming-soon.page'
import { ROUTE_PATHS, ROUTE_SEGMENTS } from './route.constants'
import { RedirectIfAuth, RequireAuth } from './auth-guards'
import { BuildingsPage } from '../../features/buildings'
import { FloorsPage } from '../../features/floors'
import { RoomsPage } from '../../features/rooms'
import { RecordsPage } from '../../features/records'
import { AssetsPage } from '../../features/assets'

export const appRoutes: RouteObject[] = [
  {
    path: ROUTE_PATHS.root,
    children: [
      { index: true, Component: IndexRedirect },
      {
        path: ROUTE_SEGMENTS.login,
        Component: RedirectIfAuth,
        children: [{ index: true, Component: LoginPage }],
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: DashboardLayout,
            children: [
              { path: ROUTE_SEGMENTS.dashboard, Component: DashboardPage },
              { path: ROUTE_SEGMENTS.students, Component: StudentList },
              {
                path: ROUTE_SEGMENTS.facilities,
                children: [
                  { path: ROUTE_SEGMENTS.buildings, Component: BuildingsPage },
                  { path: ROUTE_SEGMENTS.floors, Component: FloorsPage },
                  { path: ROUTE_SEGMENTS.rooms, Component: RoomsPage },
                  { path: ROUTE_SEGMENTS.assets, Component: AssetsPage },
                ],
              },
              { path: ROUTE_SEGMENTS.iot, Component: ComingSoonPage },
              { path: ROUTE_SEGMENTS.aiAlerts, Component: ComingSoonPage },
              { path: ROUTE_SEGMENTS.payments, Component: ComingSoonPage },
              { path: ROUTE_SEGMENTS.packages, Component: ComingSoonPage },
              { path: ROUTE_SEGMENTS.reports, Component: ComingSoonPage },
              { path: ROUTE_SEGMENTS.records, Component: RecordsPage },
            ],
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
