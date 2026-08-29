import { ClipboardList, DoorOpen } from 'lucide-react'
import type { AppRoutePath, SidebarNavigationItem } from '../../common/types'
import { ROUTE_PATHS } from './route.constants'

export const STUDENT_NAVIGATION: (SidebarNavigationItem & { path: AppRoutePath })[] = [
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
]
