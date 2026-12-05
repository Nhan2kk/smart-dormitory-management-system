import { RoomUtilityBillsPage, StudentRoomUtilityBillsPage } from '../../features/room-utilities'
import { SupportChatPage } from '../../features/support-chat/pages/SupportChatPage'
import { SupportChatSettingsPage } from '../../features/support-chat/pages/SupportChatSettingsPage'
import { RegistrationApplicationsPage } from '../../features/registration-applications/pages/RegistrationApplicationsPage'
import { Navigate, type RouteObject } from 'react-router'
import { DashboardPage } from '../../features/dashboard'
import { HelpPage } from '../../features/help'
import { StudentList } from '../../features/students'
import { ForgotPasswordPage, LoginPage } from '../../features/auth'
import { DashboardLayout } from '../../common/layouts/DashboardLayout'
import { StudentLayout } from '../../common/layouts/StudentLayout'
import { ErrorShell } from '../../common/layouts/ErrorShell'
import { IndexRedirect } from './index-redirect'
import { NotFoundPage } from './not-found.page'
import { ROUTE_PATHS, ROUTE_SEGMENTS } from './route.constants'
import {
  RedirectIfAuth,
  RequireAnyPermission,
  RequireAuth,
  RequirePermission,
  RequireRole,
} from './auth-guards'
import { PERMISSIONS } from '../../common/constants'
import { ForbiddenPage } from './forbidden.page'
import { BuildingsPage } from '../../features/buildings'
import { FloorsPage } from '../../features/floors'
import { RoomsPage } from '../../features/rooms'
import { EmployeesPage } from '../../features/employees/pages/EmployeesPage'
import { RecordsPage, StudentResidencyRecordPage } from '../../features/records'
import { AssetsPage } from '../../features/assets'
import { DormRegistrationPage } from '../../features/dormitory-registration'
import { CheckInPage } from '../../features/check-in/pages/CheckInPage'
import { StudentBillsPage } from '../../features/bills'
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
import { StayTermsPage } from '../../features/stay-terms'
import { AccessControlPage } from '../../features/access-control'
import { AuditLogsPage } from '../../features/audit-logs'
import { ObservabilityPage } from '../../features/observability'
import { RefundLogsPage } from '../../features/refund-logs'
import { AnomalyModelPage } from '../../features/anomaly-model'
import { RegulationsPage, StudentRegulationsPage } from '../../features/regulations'
import { ChatAiConfigPage } from '../../features/chat-ai-config'
import { ChatAiPage } from '../../features/chat-ai'
import { PreferencesPage } from '../../features/preferences'
import { PaymentManagementPage } from '../../features/payments'
import { StudentUtilitiesPage } from '../../features/student-utilities'
import { UtilityManagementPage } from '../../features/utility-management'
import { UtilityTariffConfigPage } from '../../features/utility-tariff'
import { IotDevicesPage } from '../../features/iot-devices'
import { IotIncidentsPage } from '../../features/iot-incidents'
import { StudentIotIncidentPage } from '../../features/iot-incidents/pages/StudentIotIncidentPage'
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
        path: ROUTE_SEGMENTS.forgotPassword,
        Component: RedirectIfAuth,
        children: [{ index: true, Component: ForgotPasswordPage }],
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
                        element: <RequirePermission permission={PERMISSIONS.NOTIFICATION_MANAGE} />,
                        children: [
                          {
                            path: ROUTE_SEGMENTS.notificationManagement,
                            Component: NotificationManagementPage,
                          },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.NOTIFICATION_SEND} />,
                        children: [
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
            ],
          },
          // ── Admin portal ──────────────────────────────────────────
          {
            element: <RequireRole allowed={['ADMIN', 'EMPLOYEE']} />,
            children: [
              {
                Component: DashboardLayout,
                children: [
                  { path: ROUTE_SEGMENTS.preferences, Component: PreferencesPage },
                  { path: ROUTE_SEGMENTS.help, Component: HelpPage },
                  { path: ROUTE_SEGMENTS.chatAssistant, Component: ChatAiPage },
                  {
                    element: <RequirePermission permission={PERMISSIONS.CHAT_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.supportChat, Component: SupportChatPage }],
                  },
                  {
                    element: <RequireRole allowed={['ADMIN']} />,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.supportChatSettings,
                        Component: SupportChatSettingsPage,
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.DASHBOARD_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.dashboard, Component: DashboardPage }],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.STUDENT_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.students, Component: StudentList }],
                  },
                  {
                    path: ROUTE_SEGMENTS.facilities,
                    children: [
                      {
                        element: <RequirePermission permission={PERMISSIONS.BUILDING_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.buildings, Component: BuildingsPage }],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.FLOOR_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.floors, Component: FloorsPage }],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.ROOM_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.rooms, Component: RoomsPage }],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.ASSET_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.assets, Component: AssetsPage }],
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.UTILITY_INFO_READ} />,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.utilityManagement,
                        Component: UtilityManagementPage,
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.IOT_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.iot, Component: IotDevicesPage }],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.ROOM_UTILITY_BILL_READ} />,
                    children: [
                      { path: ROUTE_SEGMENTS.roomUtilityBills, Component: RoomUtilityBillsPage },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.UTILITY_TARIFF_READ} />,
                    children: [
                      { path: ROUTE_SEGMENTS.utilityTariff, Component: UtilityTariffConfigPage },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.AI_READ} />,
                    children: [
                      { path: ROUTE_SEGMENTS.aiAlerts, Component: IotIncidentsPage },
                      { path: ROUTE_SEGMENTS.iotIncidents, Component: IotIncidentsPage },
                      { path: `${ROUTE_SEGMENTS.iotIncidents}/:id`, Component: IotIncidentsPage },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.BILL_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.payments, Component: PaymentManagementPage }],
                  },
                  {
                    path: ROUTE_SEGMENTS.reports,
                    element: (
                      <RequireAnyPermission
                        permissions={[
                          PERMISSIONS.REPORT_ROOM_READ,
                          PERMISSIONS.REPORT_OCCUPANCY_READ,
                          PERMISSIONS.REPORT_UTILITY_READ,
                          PERMISSIONS.REPORT_DEBT_READ,
                          PERMISSIONS.REPORT_REVENUE_READ,
                        ]}
                      />
                    ),
                    children: [
                      {
                        index: true,
                        element: <Navigate replace to={ROUTE_PATHS.occupancyReport} />,
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REPORT_ROOM_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.roomReport, Component: RoomReportPage }],
                      },
                      {
                        element: (
                          <RequirePermission permission={PERMISSIONS.REPORT_OCCUPANCY_READ} />
                        ),
                        children: [
                          { path: ROUTE_SEGMENTS.occupancyReport, Component: OccupancyReportPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REPORT_UTILITY_READ} />,
                        children: [
                          { path: ROUTE_SEGMENTS.utilityReport, Component: UtilityReportPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REPORT_DEBT_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.debtReport, Component: DebtReportPage }],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REPORT_REVENUE_READ} />,
                        children: [
                          { path: ROUTE_SEGMENTS.revenueReport, Component: RevenueReportPage },
                        ],
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.RESIDENCY_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.records, Component: RecordsPage }],
                  },
                  {
                    path: ROUTE_SEGMENTS.requests,
                    children: [
                      {
                        element: <RequirePermission permission={PERMISSIONS.ROOM_TRANSFER_READ} />,
                        children: [
                          {
                            path: ROUTE_SEGMENTS.roomTransferRequests,
                            Component: RoomTransferRequestsPage,
                          },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.ROOM_CHECKOUT_READ} />,
                        children: [
                          {
                            path: ROUTE_SEGMENTS.roomCheckoutRequests,
                            Component: RoomCheckoutRequestsPage,
                          },
                        ],
                      },
                      {
                        // Nhật ký hoàn tiền phát sinh từ yêu cầu trả phòng / chuyển phòng.
                        element: <RequirePermission permission={PERMISSIONS.REFUND_LOG_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.refundLogs, Component: RefundLogsPage }],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.MAINTENANCE_READ} />,
                        children: [
                          {
                            path: ROUTE_SEGMENTS.supportMaintenanceRequests,
                            Component: SupportMaintenanceRequestsPage,
                          },
                        ],
                      },
                    ],
                  },
                  {
                    path: ROUTE_SEGMENTS.registrations,
                    children: [
                      {
                        element: (
                          <RequireAnyPermission
                            permissions={[
                              PERMISSIONS.REGISTRATION_CAMPAIGN_READ,
                              PERMISSIONS.REGISTRATION_CAMPAIGN_MANAGE,
                            ]}
                          />
                        ),
                        children: [
                          {
                            path: ROUTE_SEGMENTS.registrationCampaigns,
                            Component: RegistrationCampaignsPage,
                          },
                          {
                            path: ROUTE_SEGMENTS.stayTerms,
                            Component: StayTermsPage,
                          },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REGISTRATION_READ} />,
                        children: [
                          {
                            path: ROUTE_SEGMENTS.registrationApplications,
                            Component: RegistrationApplicationsPage,
                          },
                        ],
                      },
                    ],
                  },
                  {
                    path: ROUTE_SEGMENTS.settings,
                    children: [
                      {
                        element: <RequireRole allowed={['ADMIN']} />,
                        children: [{ path: ROUTE_SEGMENTS.employees, Component: EmployeesPage }],
                      },
                      {
                        element: (
                          <RequirePermission permission={PERMISSIONS.ACCESS_CONTROL_MANAGE} />
                        ),
                        children: [
                          { path: ROUTE_SEGMENTS.accessControl, Component: AccessControlPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.AUDIT_LOG_READ} />,
                        children: [{ path: ROUTE_SEGMENTS.auditLogs, Component: AuditLogsPage }],
                      },
                      {
                        element: <RequireRole allowed={['ADMIN']} />,
                        children: [
                          { path: ROUTE_SEGMENTS.observability, Component: ObservabilityPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.ANOMALY_MODEL_READ} />,
                        children: [
                          { path: ROUTE_SEGMENTS.anomalyModel, Component: AnomalyModelPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.REGULATION_READ} />,
                        children: [
                          { path: ROUTE_SEGMENTS.regulations, Component: RegulationsPage },
                        ],
                      },
                      {
                        element: <RequirePermission permission={PERMISSIONS.AI_CONFIGURE} />,
                        children: [
                          { path: ROUTE_SEGMENTS.chatAiConfig, Component: ChatAiConfigPage },
                        ],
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
                  { path: ROUTE_SEGMENTS.help, Component: HelpPage },
                  { path: 'iot-incidents/:id', Component: StudentIotIncidentPage },
                  { path: ROUTE_SEGMENTS.preferences, Component: PreferencesPage },
                  { path: ROUTE_SEGMENTS.studentChatAssistant, Component: ChatAiPage },
                  {
                    element: <RequirePermission permission={PERMISSIONS.REGISTRATION_READ} />,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.studentRegisterDorm,
                        Component: DormRegistrationPage,
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.CHECK_IN_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.studentCheckIn, Component: CheckInPage }],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.BILL_READ} />,
                    children: [
                      { path: ROUTE_SEGMENTS.studentDebts, Component: StudentBillsPage },
                      {
                        path: ROUTE_SEGMENTS.studentRoomUtilityBills,
                        Component: StudentRoomUtilityBillsPage,
                      },
                      {
                        path: ROUTE_SEGMENTS.studentUtilities,
                        Component: StudentUtilitiesPage,
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.STUDENT_READ} />,
                    children: [{ path: ROUTE_SEGMENTS.studentProfile, Component: ProfileEditPage }],
                  },
                  {
                    element: (
                      <RequireAnyPermission
                        permissions={[
                          PERMISSIONS.ROOM_TRANSFER_READ,
                          PERMISSIONS.ROOM_CHECKOUT_READ,
                          PERMISSIONS.MAINTENANCE_READ,
                        ]}
                      />
                    ),
                    children: [
                      { path: ROUTE_SEGMENTS.studentRequests, Component: StudentRequestsPage },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.NOTIFICATION_READ} />,
                    children: [
                      { path: ROUTE_SEGMENTS.studentNotifications, Component: NotifyInboxPage },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.REGULATION_READ} />,
                    children: [
                      {
                        path: ROUTE_SEGMENTS.studentRegulations,
                        Component: StudentRegulationsPage,
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission={PERMISSIONS.RESIDENCY_READ} />,
                    children: [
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
          {
            Component: ErrorShell,
            children: [
              { path: ROUTE_SEGMENTS.forbidden, Component: ForbiddenPage },
              { path: '*', Component: NotFoundPage },
            ],
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
