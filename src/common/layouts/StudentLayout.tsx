import './student-portal/student-portal.css'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../app/router/route.constants'
import { STUDENT_MENU, STUDENT_NAVIGATION } from '../../app/router/student-navigation.config'
import { useAppStore } from '../../app/store'
import { useAuthStore } from '../../app/store/auth.store'
import type { SidebarNavigationItem } from '../components/Sidebar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { filterNavigationByPermission } from '../utils/permission'
import { ChangePasswordDialog } from '../../features/auth/components/ChangePasswordDialog'
import { StudentSupportLauncher } from '../../features/support-chat/components/StudentSupportLauncher'
import { PAGE_CONTENT_CLASS } from './PageLayout'
import { StudentPortalFooter } from './student-portal/StudentPortalFooter'
import { StudentPortalHeader } from './student-portal/StudentPortalHeader'

/** Trang cần đúng chiều cao màn hình (khung chat tự cuộn bên trong) thay vì cao theo nội dung. */
const VIEWPORT_PAGES: string[] = [ROUTE_PATHS.studentChatAssistant]

/** Cổng sinh viên dạng website: header ngang cố định, nội dung giữa trang và chân trang. */
export function StudentLayout({ navigationItems }: { navigationItems?: SidebarNavigationItem[] }) {
  const { notify } = useAppStore()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logout, user, session, setSession } = useAuthStore()
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  // Khung chat nổi: chỉ tạo ở lần mở đầu tiên rồi giữ lại để không mất cuộc trò chuyện khi đóng/mở.
  // Ảnh đại diện nằm trong user của phiên đăng nhập; đổi/gỡ ảnh cập nhật phiên nên header đổi theo ngay.
  const avatarUrl = user?.avatarUrl ?? undefined
  const navigation = (navigationItems ??
    filterNavigationByPermission(STUDENT_NAVIGATION, user)) as Array<
    SidebarNavigationItem & { path: string }
  >
  const viewportPage = VIEWPORT_PAGES.includes(pathname)
  // Khung cuộn của cổng là div ngoài cùng (không phải window) nên trình duyệt không tự về đầu trang khi
  // đổi trang. Chỉ theo dõi pathname: đổi bộ lọc/tab trên query string thì giữ nguyên vị trí đang xem.
  const scrollRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, left: 0 })
  }, [pathname])
  // Nhóm menu của trang hiện tại (vd "residency"): CSS dùng để đổi khung thẻ sang kiểu website.
  const section = STUDENT_MENU.find((entry) =>
    entry.children?.some((id) =>
      navigation.some((item) => item.id === id && pathname.startsWith(item.path)),
    ),
  )?.id

  return (
    <div ref={scrollRef} className="student-portal app-scrollbar h-screen overflow-y-auto">
      <div className="flex min-h-full flex-col">
        <StudentPortalHeader
          navigation={navigation}
          avatarUrl={avatarUrl}
          onChangePasswordRequest={() => setChangePasswordOpen(true)}
          onLogoutRequest={() => setLogoutDialogOpen(true)}
        />
        <main
          data-portal-section={section}
          className={`app-content-scale student-portal-shell flex flex-col py-4 ${PAGE_CONTENT_CLASS} ${viewportPage ? 'h-[calc(100dvh-4rem)]' : 'flex-1'} [&>*]:flex-1`}
        >
          <Outlet />
        </main>
        <StudentPortalFooter />
      </div>
      {!viewportPage && (
        <StudentSupportLauncher
          aiAllowed={navigation.some((item) => item.id === 'student-chat-assistant')}
        />
      )}
      <ConfirmDialog
        open={logoutDialogOpen}
        tone="danger"
        title={t('common.logoutConfirmTitle')}
        message={t('common.logoutConfirmMessage')}
        confirmLabel={t('common.logout')}
        cancelLabel={t('common.cancel')}
        loading={loggingOut}
        onCancel={() => setLogoutDialogOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true)
          try {
            await logout()
            notify(t('common.logoutSuccess'), 'success')
            setLogoutDialogOpen(false)
            void navigate(ROUTE_PATHS.login, { replace: true })
          } catch {
            notify(t('common.logoutError'), 'error')
          } finally {
            setLoggingOut(false)
          }
        }}
      />
      <ChangePasswordDialog
        open={changePasswordOpen}
        accessToken={session?.accessToken ?? ''}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={() => {
          setChangePasswordOpen(false)
          setSession(null)
          void navigate(ROUTE_PATHS.login, { replace: true })
        }}
      />
    </div>
  )
}
