import {
  CircleHelp,
  ClipboardList,
  DoorOpen,
  FileBadge,
  LayoutDashboard,
  Send,
  UserRound,
  WalletCards,
  BellRing,
  Settings2,
  MessageCircle,
  Zap,
} from 'lucide-react'
import type { AppRoutePath, SidebarNavigationItem } from '../../common/types'
import { PERMISSIONS } from '../../common/constants'
import { ROUTE_PATHS } from './route.constants'

export const STUDENT_NAVIGATION: (SidebarNavigationItem & { path: AppRoutePath })[] = [
  {
    id: 'student-dashboard',
    labelKey: 'common.dashboard',
    path: ROUTE_PATHS.studentHome,
    icon: LayoutDashboard,
    end: true,
  },
  {
    id: 'student-notifications',
    labelKey: 'common.notificationInbox',
    path: ROUTE_PATHS.studentNotifications,
    icon: BellRing,
    permission: PERMISSIONS.NOTIFICATION_READ,
  },
  {
    id: 'register-dorm',
    labelKey: 'common.registerDorm',
    path: ROUTE_PATHS.studentRegisterDorm,
    icon: ClipboardList,
    permission: PERMISSIONS.REGISTRATION_READ,
  },
  {
    id: 'check-in',
    labelKey: 'common.checkIn',
    path: ROUTE_PATHS.studentCheckIn,
    icon: DoorOpen,
    permission: PERMISSIONS.CHECK_IN_READ,
  },
  {
    id: 'student-residency-record',
    labelKey: 'common.residencyRecord',
    path: ROUTE_PATHS.studentResidencyRecord,
    icon: FileBadge,
    permission: PERMISSIONS.RESIDENCY_READ,
  },
  {
    id: 'student-utilities',
    labelKey: 'common.utilities',
    path: ROUTE_PATHS.studentUtilities,
    icon: Zap,
    permission: PERMISSIONS.BILL_READ,
  },
  {
    id: 'debts',
    labelKey: 'common.debts',
    path: ROUTE_PATHS.studentDebts,
    icon: WalletCards,
    permission: PERMISSIONS.BILL_READ,
  },
  {
    id: 'student-requests',
    labelKey: 'common.myRequests',
    path: ROUTE_PATHS.studentRequests,
    icon: Send,
    anyPermissions: [
      PERMISSIONS.ROOM_TRANSFER_READ,
      PERMISSIONS.ROOM_CHECKOUT_READ,
      PERMISSIONS.MAINTENANCE_READ,
    ],
  },
  {
    id: 'student-profile',
    labelKey: 'common.personalProfile',
    path: ROUTE_PATHS.studentProfile,
    icon: UserRound,
    permission: PERMISSIONS.STUDENT_READ,
  },
  {
    id: 'student-chat-assistant',
    labelKey: 'common.chatAssistant',
    path: ROUTE_PATHS.studentChatAssistant,
    icon: MessageCircle,
  },
  {
    id: 'student-preferences',
    labelKey: 'common.settings',
    path: ROUTE_PATHS.studentPreferences,
    icon: Settings2,
  },
  {
    id: 'student-help',
    labelKey: 'common.help',
    path: ROUTE_PATHS.studentHelp,
    icon: CircleHelp,
  },
]
