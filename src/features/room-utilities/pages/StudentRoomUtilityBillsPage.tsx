import { Navigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'

/** Giữ liên kết cũ hoạt động sau khi gộp hóa đơn vào trang điện nước. */
export function StudentRoomUtilityBillsPage() {
  return <Navigate replace to={`${ROUTE_PATHS.studentUtilities}#room-utility-bills`} />
}
