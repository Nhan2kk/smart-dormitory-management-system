import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { HomeKeyDate } from './home-dates'

/** Trang mở ra khi bấm vào từng loại mốc. */
export const KEY_DATE_PATHS: Record<HomeKeyDate['path'], string> = {
  register: ROUTE_PATHS.studentRegisterDorm,
  debts: ROUTE_PATHS.studentDebts,
  residency: ROUTE_PATHS.studentResidencyRecord,
  utilityBills: ROUTE_PATHS.studentRoomUtilityBills,
}
