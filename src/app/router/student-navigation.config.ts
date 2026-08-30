import { ClipboardList, DoorOpen, LayoutDashboard, UserRound, WalletCards } from 'lucide-react'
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
    id: 'debts',
    labelKey: 'common.debts',
    path: ROUTE_PATHS.studentDebts,
    icon: WalletCards,
  },
  {
    id: 'student-profile',
    labelKey: 'common.personalProfile',
    path: ROUTE_PATHS.studentProfile,
    icon: UserRound,
  },
]
