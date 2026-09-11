import { ShieldX } from 'lucide-react'
import { Link } from 'react-router'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'

export function ForbiddenPage() {
  const { user } = useAuthStore()
  const home = user?.role === 'STUDENT' ? ROUTE_PATHS.studentHome : ROUTE_PATHS.dashboard

  return (
    <div className="bg-canvas grid min-h-screen place-items-center p-5 text-center">
      <div className="border-app-border bg-surface max-w-md rounded-xl border p-6">
        <ShieldX className="text-danger mx-auto" size={48} />
        <h1 className="text-app mt-4 text-[22px] font-semibold">Không có quyền truy cập</h1>
        <p className="text-app-muted mt-2">
          Tài khoản của bạn chưa được cấp quyền sử dụng chức năng này.
        </p>
        <Link
          to={home}
          className="bg-primary text-on-primary mt-5 inline-flex rounded-lg px-4 py-2 font-semibold"
        >
          Quay về trang chính
        </Link>
      </div>
    </div>
  )
}
