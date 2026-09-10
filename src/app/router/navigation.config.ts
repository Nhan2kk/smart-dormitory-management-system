import {
  BarChart3,
  BellRing,
  Bot,
  Boxes,
  Building2,
  CreditCard,
  Layers,
  LayoutDashboard,
  Package,
  Users,
  Warehouse,
  FileText,
  Send,
  ClipboardList,
  ArrowLeftRight,
  LogOut,
  Wrench,
  CalendarCog,
  CalendarDays,
  ListChecks,
  Settings,
  ShieldCheck,
  BedDouble,
  Droplets,
  Banknote,
  ReceiptText,
} from 'lucide-react'
import type { AppRoutePath, SidebarNavigationItem } from '../../common/types'
import { ROUTE_PATHS } from './route.constants'

export const MAIN_NAVIGATION: (SidebarNavigationItem & { path: AppRoutePath })[] = [
  {
    id: 'dashboard',
    labelKey: 'common.dashboard',
    path: ROUTE_PATHS.dashboard,
    icon: LayoutDashboard,
    end: true,
  },
  { id: 'students', labelKey: 'common.students', path: ROUTE_PATHS.students, icon: Users },
  {
    id: 'facilities',
    labelKey: 'common.facilities',
    path: ROUTE_PATHS.buildings,
    icon: Warehouse,
    children: [
      {
        id: 'buildings',
        labelKey: 'common.buildings',
        path: ROUTE_PATHS.buildings,
        icon: Building2,
      },
      {
        id: 'floors',
        labelKey: 'common.floors',
        path: ROUTE_PATHS.floors,
        icon: Layers,
      },
      {
        id: 'rooms',
        labelKey: 'common.rooms',
        path: ROUTE_PATHS.rooms,
        icon: Building2,
      },
      {
        id: 'assets',
        labelKey: 'common.assets',
        path: ROUTE_PATHS.assets,
        icon: Package,
      },
    ],
  },
  { id: 'records', labelKey: 'common.records', path: ROUTE_PATHS.records, icon: FileText },
  {
    id: 'requests',
    labelKey: 'common.requestManagement',
    path: ROUTE_PATHS.roomTransferRequests,
    icon: ClipboardList,
    children: [
      {
        id: 'room-transfer-requests',
        labelKey: 'common.roomTransferRequests',
        path: ROUTE_PATHS.roomTransferRequests,
        icon: ArrowLeftRight,
      },
      {
        id: 'room-checkout-requests',
        labelKey: 'common.roomCheckoutRequests',
        path: ROUTE_PATHS.roomCheckoutRequests,
        icon: LogOut,
      },
      {
        id: 'support-maintenance-requests',
        labelKey: 'common.supportMaintenanceRequests',
        path: ROUTE_PATHS.supportMaintenanceRequests,
        icon: Wrench,
      },
    ],
  },
  {
    id: 'notifications',
    labelKey: 'common.notifications',
    path: ROUTE_PATHS.notifications,
    icon: BellRing,
    children: [
      {
        id: 'notification-inbox',
        labelKey: 'common.notificationInbox',
        path: ROUTE_PATHS.notifications,
        icon: BellRing,
        end: true,
      },
      {
        id: 'notification-management',
        labelKey: 'common.notificationManagement',
        path: ROUTE_PATHS.notificationManagement,
        icon: BellRing,
      },
      {
        id: 'notification-create',
        labelKey: 'common.sendNotification',
        path: ROUTE_PATHS.notificationCreate,
        icon: Send,
      },
    ],
  },
  {
    id: 'registrations',
    labelKey: 'common.registrationManagement',
    path: ROUTE_PATHS.registrationCampaigns,
    icon: CalendarDays,
    children: [
      {
        id: 'registration-campaigns',
        labelKey: 'common.registrationCampaigns',
        path: ROUTE_PATHS.registrationCampaigns,
        icon: CalendarCog,
      },
      {
        id: 'registration-applications',
        labelKey: 'common.registrationApplications',
        path: ROUTE_PATHS.registrationApplications,
        icon: ListChecks,
      },
    ],
  },
  { id: 'iot', labelKey: 'common.iot', path: ROUTE_PATHS.iot, icon: Boxes },
  { id: 'ai-alerts', labelKey: 'common.aiAlerts', path: ROUTE_PATHS.aiAlerts, icon: Bot },
  { id: 'payments', labelKey: 'common.payments', path: ROUTE_PATHS.payments, icon: CreditCard },
  {
    id: 'system-settings',
    labelKey: 'common.systemSettings',
    path: ROUTE_PATHS.accessControl,
    icon: Settings,
    children: [
      {
        id: 'access-control',
        labelKey: 'common.accessControl',
        path: ROUTE_PATHS.accessControl,
        icon: ShieldCheck,
      },
      {
        id: 'regulations',
        labelKey: 'common.regulations',
        path: ROUTE_PATHS.regulations,
        icon: FileText,
      },
      {
        id: 'chat-ai-config',
        labelKey: 'common.chatAiConfig',
        path: ROUTE_PATHS.chatAiConfig,
        icon: Bot,
      },
    ],
  },
]

export const REPORT_NAVIGATION: SidebarNavigationItem & { path: AppRoutePath } = {
  id: 'reports',
  labelKey: 'common.systemReport',
  path: ROUTE_PATHS.occupancyReport,
  icon: BarChart3,
  children: [
    {
      id: 'room-report',
      labelKey: 'common.roomReport',
      path: ROUTE_PATHS.roomReport,
      icon: Building2,
    },
    {
      id: 'occupancy-report',
      labelKey: 'common.occupancyReport',
      path: ROUTE_PATHS.occupancyReport,
      icon: BedDouble,
    },
    {
      id: 'utility-report',
      labelKey: 'common.utilityReport',
      path: ROUTE_PATHS.utilityReport,
      icon: Droplets,
    },
    {
      id: 'debt-report',
      labelKey: 'common.debtReport',
      path: ROUTE_PATHS.debtReport,
      icon: ReceiptText,
    },
    {
      id: 'revenue-report',
      labelKey: 'common.revenueReport',
      path: ROUTE_PATHS.revenueReport,
      icon: Banknote,
    },
  ],
}
export const ADMIN_NAVIGATION = [...MAIN_NAVIGATION, REPORT_NAVIGATION]
export const EMPLOYEE_NAVIGATION = MAIN_NAVIGATION.filter((item) => item.id === 'notifications')
export const HEADER_ACTIONS = { notifications: BellRing } as const
