import { HelpCircle, Languages, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../app/router/route.constants'
import { MAIN_NAVIGATION, REPORT_NAVIGATION } from '../../app/router/navigation.config'
import { useAppStore } from '../../app/store'
import { useAuthStore } from '../../app/store/auth.store'
import { useTheme } from '../../app/store/theme.store'
import { useNotificationStore } from '../../app/store/notification.store'
import { NotificationCenter } from '../components/NotificationCenter'
import { Sidebar } from '../components/Sidebar'

const SIDEBAR_STORAGE_KEY = 'smart-dorm.sidebar-collapsed'

export function DashboardLayout() {
  const { toast, dismissToast } = useAppStore()
  const { theme, toggleTheme } = useTheme()
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore()
  const { logout } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true',
  )
  const currentPage = [...MAIN_NAVIGATION, REPORT_NAVIGATION].find((item) => pathname === item.path)

  useEffect(() => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed))
  }, [sidebarCollapsed])
  const switchLanguage = () =>
    void i18n.changeLanguage(i18n.resolvedLanguage === 'en' ? 'vi' : 'en')

  return (
    <div className="bg-canvas h-screen overflow-hidden">
      <Sidebar
        items={MAIN_NAVIGATION}
        reportItem={REPORT_NAVIGATION}
        mobileOpen={mobileOpen}
        collapsed={sidebarCollapsed}
        onMobileClose={() => setMobileOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((current) => !current)}
      />
      <div
        className={`flex h-screen min-w-0 flex-col overflow-hidden transition-[padding] duration-300 ${sidebarCollapsed ? 'lg:pl-[88px]' : 'lg:pl-[272px]'}`}
      >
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
            <div className="focus-group bg-surface-muted hidden max-w-md flex-1 items-center rounded-full px-3 sm:flex">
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
                className="text-app-muted interactive-muted flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold"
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
                onMarkAllAsRead={markAllAsRead}
                onSelect={(notification) => {
                  markAsRead(notification.id)
                  if (notification.targetPath) void navigate(notification.targetPath)
                }}
              />
              <button
                type="button"
                title={t('common.settings')}
                className="text-app-muted interactive-muted hidden rounded-lg p-2 sm:block"
              >
                <Settings size={19} />
              </button>
              <button
                type="button"
                title={t('common.help')}
                className="text-app-muted interactive-muted hidden rounded-lg p-2 sm:block"
              >
                <HelpCircle size={19} />
              </button>
              <button
                type="button"
                title={t('common.logout')}
                className="text-app-muted interactive-muted flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
                onClick={async () => {
                  await logout()
                  void navigate(ROUTE_PATHS.login, { replace: true })
                }}
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">{t('common.logout')}</span>
              </button>
            </div>
          </div>
        </header>
        <div className="border-app-border bg-surface shrink-0 border-b px-5 py-3 lg:hidden">
          <p className="text-app text-sm font-semibold">
            {currentPage ? t(currentPage.labelKey) : t('common.systemName')}
          </p>
        </div>
        <main className="app-scrollbar min-h-0 w-full flex-1 overflow-y-auto p-5">
          <Outlet />
        </main>
      </div>
      {toast && (
        <button
          type="button"
          onClick={dismissToast}
          className={`fixed bottom-5 right-5 z-[60] rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${toast.type === 'success' ? 'soft-success' : 'soft-danger'}`}
        >
          {toast.message}
        </button>
      )}
    </div>
  )
}
