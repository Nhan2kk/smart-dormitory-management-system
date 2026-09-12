import { useAuthStore } from '../../app/store/auth.store'
import { DashboardLayout } from './DashboardLayout'
import { StudentLayout } from './StudentLayout'

/** Keep the portal chrome while leaving the sidebar navigation visually empty. */
export function ErrorShell() {
  const { user } = useAuthStore()

  return (
    <div>
      {user?.role === 'STUDENT' ? (
        <StudentLayout navigationItems={[]} />
      ) : (
        <DashboardLayout navigationItems={[]} />
      )}
    </div>
  )
}
