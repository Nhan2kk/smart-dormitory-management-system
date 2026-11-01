import './student-portal/student-portal.css'
import { Bot, ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../app/router/route.constants'
import { STUDENT_MENU, STUDENT_NAVIGATION } from '../../app/router/student-navigation.config'
import { useAppStore } from '../../app/store'
import { useAuthStore } from '../../app/store/auth.store'
import type { SidebarNavigationItem } from '../components/Sidebar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PERMISSIONS } from '../constants'
import { filterNavigationByPermission, hasPermission } from '../utils/permission'
import { ChangePasswordDialog } from '../../features/auth/components/ChangePasswordDialog'
import { StudentChatPopup } from '../../features/chat-ai/components/StudentChatPopup'
import { getStudentProfile } from '../../features/profile/api/profile.api'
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
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMounted, setChatMounted] = useState(false)
  const avatarUrl = useStudentAvatar()
  const navigation = (navigationItems ??
    filterNavigationByPermission(STUDENT_NAVIGATION, user)) as Array<
    SidebarNavigationItem & { path: string }
  >
  const viewportPage = VIEWPORT_PAGES.includes(pathname)
  // Nhóm menu của trang hiện tại (vd "residency"): CSS dùng để đổi khung thẻ sang kiểu website.
  const section = STUDENT_MENU.find((entry) =>
    entry.children?.some((id) =>
      navigation.some((item) => item.id === id && pathname.startsWith(item.path)),
    ),
  )?.id

  return (
    <div className="student-portal app-scrollbar h-screen overflow-y-auto">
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
      {!viewportPage && navigation.some((item) => item.id === 'student-chat-assistant') && (
        <>
          {chatMounted && <StudentChatPopup open={chatOpen} onClose={() => setChatOpen(false)} />}
          <button
            type="button"
            aria-expanded={chatOpen}
            aria-label={t('studentPortal.askAssistant')}
            title={t('studentPortal.askAssistant')}
            onClick={() => {
              setChatMounted(true)
              setChatOpen((current) => !current)
            }}
            className={`student-portal-assistant ${chatOpen ? 'is-open' : ''}`}
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15">
              {chatOpen ? <X size={20} /> : <Bot size={21} />}
            </span>
            {!chatOpen && (
              <span className="student-portal-assistant-label">
                {t('studentPortal.askAssistant')}
                <ChevronRight size={16} />
              </span>
            )}
          </button>
        </>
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

/** Ảnh đại diện từ hồ sơ sinh viên; lỗi tải thì header dùng chữ cái đầu nên không cần báo lỗi. */
function useStudentAvatar() {
  const { user } = useAuthStore()
  const [avatar, setAvatar] = useState<{ userId: string; url?: string } | null>(null)
  const allowed = hasPermission(user, PERMISSIONS.STUDENT_READ)
  const userId = user?.id ?? ''
  useEffect(() => {
    if (!allowed || !userId) return
    let active = true
    getStudentProfile()
      .then((profile) => active && setAvatar({ userId, url: profile.avatarUrl }))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [allowed, userId])
  return avatar?.userId === userId ? avatar.url : undefined
}
