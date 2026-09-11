import {
  ClipboardList,
  DoorOpen,
  FileBadge,
  LayoutDashboard,
  Send,
  UserRound,
  WalletCards,
  BellRing,
} from 'lucide-react'
import type { AppRoutePath, SidebarNavigationItem } from '../../common/types'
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
  },
  {
    id: 'register-dorm',
    labelKey: 'common.registerDorm',
    path: ROUTE_PATHS.studentRegisterDorm,
    icon: ClipboardList,
  },
  {
    id: 'check-in',
    labelKey: 'common.checkIn',
    path: ROUTE_PATHS.studentCheckIn,
    icon: DoorOpen,
  },
  {
    id: 'student-residency-record',
    labelKey: 'common.residencyRecord',
    path: ROUTE_PATHS.studentResidencyRecord,
    icon: FileBadge,
  },
  {
    id: 'debts',
    labelKey: 'common.debts',
    path: ROUTE_PATHS.studentDebts,
    icon: WalletCards,
  },
  {
    id: 'student-requests',
    labelKey: 'common.myRequests',
    path: ROUTE_PATHS.studentRequests,
    icon: Send,
  },
  {
    id: 'student-profile',
    labelKey: 'common.personalProfile',
    path: ROUTE_PATHS.studentProfile,
    icon: UserRound,
  },
]
