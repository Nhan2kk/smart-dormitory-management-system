import {
  Camera,
  ChevronDown,
  HelpCircle,
  ImageOff,
  KeyRound,
  Languages,
  LogOut,
  Menu,
  Moon,
  Settings2,
  Sun,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import logo from '../../../assets/images/logo.png'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { STUDENT_MENU, type StudentMenuEntry } from '../../../app/router/student-navigation.config'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAvatarChange } from '../../hooks/useAvatarChange'
import { useNotificationStore } from '../../../app/store/notification.store'
import { useTheme } from '../../../app/store/theme.store'
import type { SidebarNavigationItem } from '../../types'
import { NotificationCenter } from '../../components/NotificationCenter'
import { StudentAvatar } from './StudentAvatar'

type NavItem = SidebarNavigationItem & { path: string }

type Props = {
  /** Các mục người dùng được phép xem (đã lọc quyền). */
  navigation: NavItem[]
  avatarUrl?: string
  onChangePasswordRequest: () => void
  onLogoutRequest: () => void
}

/** Header cổng sinh viên dạng website: logo, menu ngang, thông báo, tiện ích và tài khoản. */
export function StudentPortalHeader({
  navigation,
  avatarUrl,
  onChangePasswordRequest,
  onLogoutRequest,
}: Props) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { theme, toggleTheme } = useTheme()
  const { user } = useAuthStore()
  const avatar = useAvatarChange()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const notifications = useNotificationStore()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const headerRef = useRef<HTMLElement | null>(null)
  const byId = new Map(navigation.map((item) => [item.id, item]))
  const entries = STUDENT_MENU.map((entry) => ({
    ...entry,
    items: (entry.children ?? []).flatMap((id) => byId.get(id) ?? []),
  })).filter((entry) =>
    entry.children ? entry.items.length > 0 : navigation.some((item) => item.path === entry.path),
  )
  const fullName = user?.fullName ?? t('studentPortal.account.student')

  // Đổi trang thì đóng mọi menu đang mở.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpenMenu(null)
    setMobileOpen(false)
  }

  useEffect(() => {
    if (!openMenu) return
    const close = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpenMenu(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [openMenu])

  const isActive = (entry: (typeof entries)[number]) =>
    entry.path
      ? entry.end
        ? pathname === entry.path
        : pathname.startsWith(entry.path)
      : entry.items.some((item) => pathname.startsWith(item.path))

  const toggle = (id: string) => setOpenMenu((current) => (current === id ? null : id))

  const accountActions = [
    {
      key: 'profile',
      icon: UserRound,
      label: t('studentPortal.account.profile'),
      onClick: () => void navigate(ROUTE_PATHS.studentProfile),
      hidden: !byId.has('student-profile'),
    },
    {
      key: 'settings',
      icon: Settings2,
      label: t('studentPortal.account.settings'),
      onClick: () => void navigate(ROUTE_PATHS.studentPreferences),
    },
    {
      key: 'avatar',
      icon: Camera,
      label: avatar.busy ? t('avatar.uploading') : t('avatar.change'),
      onClick: avatar.pick,
    },
    {
      key: 'avatar-remove',
      icon: ImageOff,
      label: t('avatar.remove'),
      onClick: () => void avatar.remove(),
      hidden: !avatar.avatarUrl,
    },
    {
      key: 'password',
      icon: KeyRound,
      label: t('common.changePassword'),
      onClick: onChangePasswordRequest,
    },
    {
      key: 'help',
      icon: HelpCircle,
      label: t('common.help'),
      onClick: () => void navigate(ROUTE_PATHS.studentHelp),
    },
  ].filter((action) => !action.hidden)

  return (
    <header ref={headerRef} className="student-portal-header sticky top-0 z-40 shrink-0">
      <div className="student-portal-shell flex h-16 items-center gap-3">
        <button
          type="button"
          aria-label={t('studentPortal.menu.openMenu')}
          className="text-app-muted interactive-muted rounded-lg p-2 lg:hidden"
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={21} />
        </button>
        <Link to={ROUTE_PATHS.studentHome} className="flex min-w-0 items-center gap-2.5">
          <span className="student-portal-logo grid h-10 w-10 shrink-0 place-items-center rounded-xl">
            <img src={logo} alt="" className="h-7 w-7 object-contain" />
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="text-primary block text-lg leading-6 font-extrabold tracking-tight">
              {t('studentPortal.brand')}
            </span>
            <span className="text-app-muted block truncate text-[11px] leading-4">
              {t('studentPortal.tagline')}
            </span>
          </span>
        </Link>

        <nav
          aria-label={t('studentPortal.menu.home')}
          className="student-portal-nav mx-auto hidden items-center lg:flex"
        >
          {entries.map((entry) =>
            entry.path ? (
              <NavLink
                key={entry.id}
                to={entry.path}
                end={entry.end}
                className={`student-portal-nav-link ${isActive(entry) ? 'is-active' : ''}`}
              >
                {t(entry.labelKey)}
              </NavLink>
            ) : (
              <div key={entry.id} className="relative flex">
                <button
                  type="button"
                  aria-expanded={openMenu === entry.id}
                  onClick={() => toggle(entry.id)}
                  className={`student-portal-nav-link ${isActive(entry) ? 'is-active' : ''}`}
                >
                  {t(entry.labelKey)}
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${openMenu === entry.id ? 'rotate-180' : ''}`}
                  />
                </button>
                {openMenu === entry.id && <MegaMenu entry={entry} items={entry.items} />}
              </div>
            ),
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button
            type="button"
            title={t('studentPortal.switchLanguage')}
            onClick={() => void i18n.changeLanguage(i18n.resolvedLanguage === 'en' ? 'vi' : 'en')}
            className="text-app-muted interactive-muted hidden items-center gap-1 rounded-full px-2 py-2 text-xs font-semibold sm:flex"
          >
            <Languages size={18} />
            <span>{i18n.resolvedLanguage === 'en' ? 'EN' : 'VI'}</span>
          </button>
          <button
            type="button"
            title={t(
              theme === 'light' ? 'studentPortal.switchToDark' : 'studentPortal.switchToLight',
            )}
            aria-label={t(
              theme === 'light' ? 'studentPortal.switchToDark' : 'studentPortal.switchToLight',
            )}
            onClick={toggleTheme}
            className="text-app-muted interactive-muted hidden rounded-full p-2 sm:block"
          >
            {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
          </button>
          {/* Chuông thông báo nằm ngay bên trái avatar. */}
          <NotificationCenter
            notifications={notifications.notifications}
            unreadCount={notifications.unreadCount}
            loading={notifications.loading}
            socketConnected={notifications.socketConnected}
            error={notifications.error}
            onMarkAllAsRead={() => void notifications.markAllAsRead()}
            onAcknowledge={(id) => void notifications.acknowledge(id)}
            onSelect={(notification) => {
              void notifications.markAsRead(notification.id)
              if (notification.targetPath?.startsWith('/student/')) {
                void navigate(notification.targetPath)
              } else if (notification.targetPath) {
                notify('Đường dẫn thông báo không dành cho sinh viên.', 'warning')
              }
            }}
          />

          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'account'}
              aria-label={t('common.accountMenu')}
              onClick={() => toggle('account')}
              className="student-portal-account flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1"
            >
              <StudentAvatar name={fullName} url={avatarUrl} size="h-8 w-8" />
              <span className="hidden max-w-44 text-left md:block">
                <span className="text-app block truncate text-[13px] leading-5 font-semibold">
                  {fullName}
                </span>
                <span className="text-app-muted block truncate text-[11px] leading-4">
                  {user?.studentCode ?? user?.username ?? t('studentPortal.account.student')}
                </span>
              </span>
              <ChevronDown
                size={16}
                className={`text-app-muted transition-transform ${openMenu === 'account' ? 'rotate-180' : ''}`}
              />
            </button>
            {openMenu === 'account' && (
              <div className="student-portal-dropdown absolute top-full right-0 mt-2 w-64 p-1.5">
                <div className="border-app-border mb-1 flex items-center gap-2.5 border-b px-2 pt-1.5 pb-2.5">
                  <StudentAvatar
                    name={fullName}
                    url={avatarUrl}
                    size="h-10 w-10"
                    className="student-portal-avatar"
                  />
                  <div className="min-w-0">
                    <p className="text-app truncate text-sm font-semibold">{fullName}</p>
                    <p className="text-app-muted truncate text-xs">
                      {user?.email ?? t('studentPortal.account.student')}
                    </p>
                  </div>
                </div>
                {accountActions.map((action) => (
                  <button
                    key={action.key}
                    type="button"
                    onClick={() => {
                      setOpenMenu(null)
                      action.onClick()
                    }}
                    className="text-app interactive-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-medium"
                  >
                    <span className="soft-primary grid h-7 w-7 shrink-0 place-items-center rounded-lg">
                      <action.icon size={15} />
                    </span>
                    {action.label}
                  </button>
                ))}
                <div className="border-app-border my-1 border-t" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null)
                    onLogoutRequest()
                  }}
                  className="text-danger interactive-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-semibold"
                >
                  <span className="soft-danger grid h-7 w-7 shrink-0 place-items-center rounded-lg">
                    <LogOut size={15} />
                  </span>
                  {t('common.logout')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <MobileMenu
          entries={entries}
          onClose={() => setMobileOpen(false)}
          account={
            <div className="student-portal-drawer-account">
              <StudentAvatar name={fullName} url={avatarUrl} size="h-11 w-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{fullName}</p>
                <p className="truncate text-xs opacity-80">
                  {user?.studentCode ?? user?.username ?? t('studentPortal.account.student')}
                </p>
              </div>
              {byId.has('student-profile') && (
                <Link
                  to={ROUTE_PATHS.studentProfile}
                  aria-label={t('studentPortal.account.profile')}
                  title={t('studentPortal.account.profile')}
                  className="student-portal-drawer-chip"
                >
                  <UserRound size={16} />
                </Link>
              )}
            </div>
          }
          extra={
            <div className="student-portal-drawer-footer">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void navigate(ROUTE_PATHS.studentHelp)}
                  className="student-portal-drawer-tool"
                >
                  <HelpCircle size={18} />
                  <span>{t('common.help')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void i18n.changeLanguage(i18n.resolvedLanguage === 'en' ? 'vi' : 'en')
                  }
                  className="student-portal-drawer-tool"
                >
                  <Languages size={18} />
                  <span>{i18n.resolvedLanguage === 'en' ? 'English' : 'Tiếng Việt'}</span>
                </button>
                <button type="button" onClick={toggleTheme} className="student-portal-drawer-tool">
                  {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                  <span>
                    {t(theme === 'light' ? 'studentPortal.themeDark' : 'studentPortal.themeLight')}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  onLogoutRequest()
                }}
                className="student-portal-drawer-logout"
              >
                <LogOut size={17} /> {t('common.logout')}
              </button>
            </div>
          }
        />
      )}
    </header>
  )
}

/** Menu thả xuống của một nhóm: mỗi mục có biểu tượng, tên và mô tả ngắn. */
function MegaMenu({ entry, items }: { entry: StudentMenuEntry; items: NavItem[] }) {
  const { t } = useTranslation()
  return (
    <div
      className={`student-portal-dropdown absolute top-full left-1/2 mt-1 -translate-x-1/2 p-2 ${items.length > 3 ? 'grid w-[34rem] grid-cols-2 gap-1' : 'w-80'}`}
      aria-label={t(entry.labelKey)}
    >
      {items.map((item) => (
        <NavLink
          key={item.id}
          to={item.path}
          className={({ isActive }) =>
            `student-portal-menu-item flex items-start gap-3 rounded-xl p-2.5 ${isActive ? 'is-active' : ''}`
          }
        >
          <span className="soft-primary grid h-9 w-9 shrink-0 place-items-center rounded-lg">
            <item.icon size={18} />
          </span>
          <span className="min-w-0">
            <span className="text-app block text-sm font-semibold">{t(item.labelKey)}</span>
            <span className="text-app-muted block text-xs leading-4">
              {t(`studentPortal.menuDescriptions.${item.id}`)}
            </span>
          </span>
        </NavLink>
      ))}
    </div>
  )
}

/** Ngăn kéo menu cho màn hình nhỏ: dải thương hiệu + thẻ sinh viên, các nhóm hiện sẵn mục con. */
function MobileMenu({
  entries,
  onClose,
  account,
  extra,
}: {
  entries: Array<StudentMenuEntry & { items: NavItem[] }>
  onClose: () => void
  account: ReactNode
  extra: ReactNode
}) {
  const { t } = useTranslation()
  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `student-portal-drawer-item ${isActive ? 'is-active' : ''}`
  return (
    <>
      <button
        type="button"
        aria-label={t('studentPortal.menu.closeMenu')}
        className="mobile-overlay fixed inset-0 z-40 lg:hidden"
        onClick={onClose}
      />
      <div className="student-portal-drawer fixed inset-y-0 left-0 z-50 flex w-[min(21rem,88vw)] flex-col lg:hidden">
        <div className="student-portal-drawer-head">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-10 w-10 object-contain" />
            <div className="min-w-0 flex-1">
              <p className="text-lg leading-6 font-extrabold tracking-tight">
                {t('studentPortal.brand')}
              </p>
              <p className="truncate text-[11px] opacity-80">{t('studentPortal.tagline')}</p>
            </div>
            <button
              type="button"
              aria-label={t('studentPortal.menu.closeMenu')}
              onClick={onClose}
              className="student-portal-drawer-chip"
            >
              <X size={18} />
            </button>
          </div>
          {account}
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {entries.map((entry) =>
            entry.path ? (
              <NavLink key={entry.id} to={entry.path} end={entry.end} className={itemClass}>
                <span className="student-portal-drawer-icon">
                  <entry.icon size={18} />
                </span>
                {t(entry.labelKey)}
              </NavLink>
            ) : (
              <div key={entry.id} className="space-y-0.5">
                <p className="student-portal-drawer-group">{t(entry.labelKey)}</p>
                {entry.items.map((item) => (
                  <NavLink key={item.id} to={item.path} className={itemClass}>
                    <span className="student-portal-drawer-icon">
                      <item.icon size={18} />
                    </span>
                    {t(item.labelKey)}
                  </NavLink>
                ))}
              </div>
            ),
          )}
        </nav>
        {extra}
      </div>
    </>
  )
}
