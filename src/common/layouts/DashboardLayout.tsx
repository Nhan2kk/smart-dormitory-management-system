import {
  ChevronsLeft,
  ChevronsRight,
  HelpCircle,
  Languages,
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../app/router/route.constants'
import { ADMIN_NAVIGATION } from '../../app/router/navigation.config'
import { useAppStore } from '../../app/store'
import { useAuthStore } from '../../app/store/auth.store'
import { useTheme } from '../../app/store/theme.store'
import { useNotificationStore } from '../../app/store/notification.store'
import { NotificationCenter } from '../components/NotificationCenter'
import { Sidebar } from '../components/Sidebar'
import type { SidebarNavigationItem } from '../components/Sidebar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { filterNavigationByPermission } from '../utils/permission'
import { ChangePasswordDialog } from '../../features/auth/components/ChangePasswordDialog'
import { useSidebarLayout } from '../hooks/useSidebarLayout'
import { PageLayout } from './PageLayout'

export function DashboardLayout({
  navigationItems,
}: {
  navigationItems?: SidebarNavigationItem[]
}) {
  const { notify } = useAppStore()
  const { theme, toggleTheme } = useTheme()
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    socketConnected,
    error: notificationsError,
    markAsRead,
    markAllAsRead,
    acknowledge,
  } = useNotificationStore()
  const { logout, user, session, setSession } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const sidebar = useSidebarLayout()
  const navigation = navigationItems ?? filterNavigationByPermission(ADMIN_NAVIGATION, user)
  const currentPage = navigation
    .flatMap((item) => (item.children?.length ? item.children : [item]))
    .find((item) => pathname === item.path)

  useEffect(() => {
    document.body.classList.add('admin-dialogs')
    return () => document.body.classList.remove('admin-dialogs')
  }, [])

  const switchLanguage = () =>
    void i18n.changeLanguage(i18n.resolvedLanguage === 'en' ? 'vi' : 'en')

  return (
    <div className="bg-canvas h-dvh overflow-hidden">
      <Sidebar
        items={navigation}
        mobileOpen={mobileOpen}
        collapsed={sidebar.collapsed}
        position={sidebar.position}
        onMobileClose={() => setMobileOpen(false)}
        onChangePasswordRequest={() => setChangePasswordOpen(true)}
        onLogoutRequest={() => setLogoutDialogOpen(true)}
      />
      <div className={`flex h-dvh min-w-0 flex-col overflow-hidden ${sidebar.contentClassName}`}>
        <header className="app-topbar border-app-border z-30 h-16 shrink-0 border-b">
          <div className="flex h-full items-center gap-3 px-5">
            <button
              type="button"
              aria-label={t('common.expandSidebar')}
              className="text-app-muted interactive-muted rounded-lg p-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            {/* Thu gọn/mở rộng sidebar dọc: nằm ngay trái ô tìm kiếm; mũi tên chỉ hướng sidebar sẽ đi. */}
            {(sidebar.position === 'left' || sidebar.position === 'right') && (
              <button
                type="button"
                onClick={sidebar.toggleCollapsed}
                title={t(sidebar.collapsed ? 'common.expandSidebar' : 'common.collapseSidebar')}
                aria-label={t(
                  sidebar.collapsed ? 'common.expandSidebar' : 'common.collapseSidebar',
                )}
                className="text-app-muted interactive-muted hidden shrink-0 rounded-lg p-2 lg:inline-flex"
              >
                {sidebar.collapsed === (sidebar.position === 'left') ? (
                  <ChevronsRight size={19} />
                ) : (
                  <ChevronsLeft size={19} />
                )}
              </button>
            )}
            <div className="focus-group bg-surface hidden max-w-md flex-1 items-center rounded-full px-3 sm:flex">
              <Search className="text-app-muted shrink-0" size={18} />
              <input
                className="text-app w-full border-0 bg-transparent px-2 py-2 text-sm outline-none"
                placeholder={t('common.search')}
              />
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={switchLanguage}
                title={t('common.language')}
                className="text-app-muted interactive-muted flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold"
              >
                <Languages size={18} />
                <span>{i18n.resolvedLanguage === 'en' ? 'EN' : 'VI'}</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={t('common.theme')}
                className="text-app-muted interactive-muted rounded-lg p-2"
              >
                {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
              </button>
              <NotificationCenter
                notifications={notifications}
                unreadCount={unreadCount}
                loading={notificationsLoading}
                socketConnected={socketConnected}
                error={notificationsError}
                onMarkAllAsRead={() => void markAllAsRead()}
                onAcknowledge={(id) => void acknowledge(id)}
                onSelect={(notification) => {
                  void markAsRead(notification.id)
                  if (
                    notification.targetPath?.startsWith('/') &&
                    !notification.targetPath.startsWith('//') &&
                    !notification.targetPath.startsWith('/student/')
                  ) {
                    void navigate(notification.targetPath)
                  } else if (notification.targetPath) {
                    notify('Đường dẫn thông báo không dành cho tài khoản này.', 'warning')
                  }
                }}
              />
              <button
                type="button"
                title={t('common.help')}
                aria-label={t('common.help')}
                onClick={() => void navigate(ROUTE_PATHS.help)}
                className="text-app-muted interactive-muted rounded-lg p-2"
              >
                <HelpCircle size={19} />
              </button>
            </div>
          </div>
        </header>
        <div className="border-app-border bg-surface shrink-0 border-b px-5 py-3 lg:hidden">
          <p className="text-app text-sm font-semibold">
            {currentPage ? t(currentPage.labelKey) : t('common.systemName')}
          </p>
        </div>
        <PageLayout>
          <Outlet />
        </PageLayout>
      </div>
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
