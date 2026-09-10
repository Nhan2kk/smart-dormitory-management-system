import { Navigate, type RouteObject } from 'react-router'
import { DashboardPage } from '../../features/dashboard'
import { StudentList } from '../../features/students'
import { LoginPage } from '../../features/auth'
import { DashboardLayout } from '../../common/layouts/DashboardLayout'
import { StudentLayout } from '../../common/layouts/StudentLayout'
import { IndexRedirect } from './index-redirect'
import { NotFoundPage } from './not-found.page'
import { ComingSoonPage } from './coming-soon.page'
import { ROUTE_PATHS, ROUTE_SEGMENTS } from './route.constants'
import { RedirectIfAuth, RequireAuth, RequireRole } from './auth-guards'
import { BuildingsPage } from '../../features/buildings'
import { FloorsPage } from '../../features/floors'
import { RoomsPage } from '../../features/rooms'
import { RecordsPage, StudentResidencyRecordPage } from '../../features/records'
import { AssetsPage } from '../../features/assets'
import { DormRegistrationPage } from '../../features/dormitory-registration'
import { CheckInPage } from '../../features/check-in/pages/CheckInPage'
import { StudentDebtsPage } from '../../features/student-debts'
import { StudentDashboardPage } from '../../features/student-dashboard'
import { ProfileEditPage } from '../../features/profile'
import {
  NotificationComposePage,
  NotificationManagementPage,
  NotifyInboxPage,
} from '../../features/notifications'
import { RoomTransferRequestsPage } from '../../features/room-transfer-requests'
import { RoomCheckoutRequestsPage } from '../../features/room-checkout-requests'
import { SupportMaintenanceRequestsPage } from '../../features/support-maintenance-requests'
import { StudentRequestsPage } from '../../features/student-requests'
import { RegistrationCampaignsPage } from '../../features/registration-campaigns'
import { AccessControlPage } from '../../features/access-control'
import { RegulationsPage } from '../../features/regulations'
import { ChatAiConfigPage } from '../../features/chat-ai-config'
import { PaymentManagementPage } from '../../features/payments'
import {
  DebtReportPage,
  OccupancyReportPage,
  RevenueReportPage,
  RoomReportPage,
  UtilityReportPage,
} from '../../features/reports'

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
            element: <RequireRole allowed={['ADMIN', 'EMPLOYEE']} />,
            children: [
              {
                Component: DashboardLayout,
                children: [
                  {
                    path: ROUTE_SEGMENTS.notifications,
                    children: [
                      { index: true, Component: NotifyInboxPage },
                      {
                        path: ROUTE_SEGMENTS.notificationManagement,
                        Component: NotificationManagementPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.notificationCreate,
                        Component: NotificationComposePage,
                      },
                    ],
                  },
                ],
              },
            ],
          },
          // ── Admin portal ──────────────────────────────────────────
          {
            element: <RequireRole allowed={['ADMIN']} />,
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
                  { path: ROUTE_SEGMENTS.payments, Component: PaymentManagementPage },
                  {
                    path: ROUTE_SEGMENTS.reports,
                    children: [
                      {
                        index: true,
                        element: <Navigate replace to={ROUTE_PATHS.occupancyReport} />,
                      },
                      {
                        path: ROUTE_SEGMENTS.roomReport,
                        Component: RoomReportPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.occupancyReport,
                        Component: OccupancyReportPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.utilityReport,
                        Component: UtilityReportPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.debtReport,
                        Component: DebtReportPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.revenueReport,
                        Component: RevenueReportPage,
                      },
                    ],
                  },
                  { path: ROUTE_SEGMENTS.records, Component: RecordsPage },
                  {
                    path: ROUTE_SEGMENTS.requests,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.roomTransferRequests,
                        Component: RoomTransferRequestsPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.roomCheckoutRequests,
                        Component: RoomCheckoutRequestsPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.supportMaintenanceRequests,
                        Component: SupportMaintenanceRequestsPage,
                      },
                    ],
                  },
                  {
                    path: ROUTE_SEGMENTS.registrations,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.registrationCampaigns,
                        Component: RegistrationCampaignsPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.registrationApplications,
                        Component: ComingSoonPage,
                      },
                    ],
                  },
                  {
                    path: ROUTE_SEGMENTS.settings,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.accessControl,
                        Component: AccessControlPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.regulations,
                        Component: RegulationsPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.chatAiConfig,
                        Component: ChatAiConfigPage,
                      },
                    ],
                  },
                ],
              },
            ],
          },
          // ── Student portal ────────────────────────────────────────
          {
            element: <RequireRole allowed={['STUDENT']} />,
            children: [
              {
                path: ROUTE_SEGMENTS.student,
                Component: StudentLayout,
                children: [
                  { index: true, Component: StudentDashboardPage },
                  {
                    path: ROUTE_SEGMENTS.studentRegisterDorm,
                    Component: DormRegistrationPage,
                  },
                  { path: ROUTE_SEGMENTS.studentCheckIn, Component: CheckInPage },
                  { path: ROUTE_SEGMENTS.studentDebts, Component: StudentDebtsPage },
                  { path: ROUTE_SEGMENTS.studentProfile, Component: ProfileEditPage },
                  { path: ROUTE_SEGMENTS.studentRequests, Component: StudentRequestsPage },
                  { path: ROUTE_SEGMENTS.studentNotifications, Component: NotifyInboxPage },
                  {
                    path: ROUTE_SEGMENTS.studentResidencyRecord,
                    Component: StudentResidencyRecordPage,
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
