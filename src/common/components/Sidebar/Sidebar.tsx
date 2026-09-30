import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  KeyRound,
  LogOut,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'
import logo from '../../../assets/images/logo.png'
import { useAuthStore } from '../../../app/store/auth.store'
import type { SidebarNavigationItem, SidebarProps } from '../../types'

const AUTH_ROLE_LABEL_KEYS: Record<string, string> = {
  ADMIN: 'common.roles.admin',
  ADMINISTRATOR: 'common.roles.admin',
  STUDENT: 'common.roles.student',
  EMPLOYEE: 'common.roles.staff',
  STAFF: 'common.roles.staff',
  ACCOUNTANT: 'common.roles.accountant',
  SECURITY: 'common.roles.security',
}

export function Sidebar({
  items,
  mobileOpen,
  collapsed,
  onMobileClose,
  onToggleCollapse,
  onChangePasswordRequest,
  onLogoutRequest,
}: SidebarProps) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const location = useLocation()
  const roleLabelKey = user?.role
    ? (AUTH_ROLE_LABEL_KEYS[user.role.toUpperCase()] ?? 'common.roles.user')
    : 'common.roles.user'
  const labelVisibility = collapsed ? 'lg:hidden' : ''
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [expandedItem, setExpandedItem] = useState<string | null>(() => {
    return (
      items.find((item) =>
        item.children?.some(
          (child) =>
            location.pathname === child.path || location.pathname.startsWith(`${child.path}/`),
        ),
      )?.id ?? null
    )
  })
  const [collapsedMenu, setCollapsedMenu] = useState<{
    item: SidebarNavigationItem
    top: number
  } | null>(null)
  const flyoutCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const accountAreaRef = useRef<HTMLDivElement | null>(null)

  useEffect(
    () => () => {
      if (flyoutCloseTimer.current) clearTimeout(flyoutCloseTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (!accountMenuOpen) return

    const closeAccountMenu = (event: PointerEvent) => {
      if (!accountAreaRef.current?.contains(event.target as Node)) setAccountMenuOpen(false)
    }
    const closeAccountMenuOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeAccountMenu)
    document.addEventListener('keydown', closeAccountMenuOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeAccountMenu)
      document.removeEventListener('keydown', closeAccountMenuOnEscape)
    }
  }, [accountMenuOpen])

  const toggleExpanded = (id: string) => {
    setExpandedItem((current) => (current === id ? null : id))
    setAccountMenuOpen(false)
  }

  const cancelFlyoutClose = () => {
    if (!flyoutCloseTimer.current) return
    clearTimeout(flyoutCloseTimer.current)
    flyoutCloseTimer.current = null
  }

  const closeFlyoutLater = () => {
    cancelFlyoutClose()
    flyoutCloseTimer.current = setTimeout(() => setCollapsedMenu(null), 140)
  }

  const showCollapsedMenu = (item: SidebarNavigationItem, target: HTMLElement) => {
    cancelFlyoutClose()
    const estimatedHeight = 44 + (item.children?.length ?? 0) * 38
    const top = Math.max(
      12,
      Math.min(target.getBoundingClientRect().top, window.innerHeight - estimatedHeight - 12),
    )
    setCollapsedMenu({ item, top })
    setAccountMenuOpen(false)
  }

  const isParentActive = (item: SidebarNavigationItem): boolean => {
    if (!item.children) return false
    return item.children.some(
      (child) => location.pathname === child.path || location.pathname.startsWith(child.path + '/'),
    )
  }

  const renderItem = (item: SidebarNavigationItem) => {
    const Icon = item.icon

    // Item with children = collapsible parent group
    if (item.children && item.children.length > 0) {
      const isExpanded = expandedItem === item.id
      const parentActive = isParentActive(item)
      const isCompact = collapsed && !mobileOpen

      return (
        <div key={item.id} onMouseLeave={isCompact ? closeFlyoutLater : undefined}>
          <button
            type="button"
            aria-expanded={isCompact ? collapsedMenu?.item.id === item.id : isExpanded}
            aria-haspopup={isCompact ? 'menu' : undefined}
            onMouseEnter={(event) => {
              if (isCompact) showCollapsedMenu(item, event.currentTarget)
            }}
            onClick={(event) => {
              if (isCompact) {
                showCollapsedMenu(item, event.currentTarget)
                return
              }
              toggleExpanded(item.id)
            }}
            className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${parentActive ? 'sidebar-active' : 'text-app-muted interactive-muted'}`}
          >
            <Icon className="shrink-0" size={19} strokeWidth={1.9} />
            <span className={`flex-1 text-left font-medium ${labelVisibility}`}>
              {t(item.labelKey)}
            </span>
            {!collapsed && (
              <span className="lg:block hidden">
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            )}
            {/* Always show chevron on mobile */}
            <span className="lg:hidden">
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </button>

          {/* Sub-menu */}
          {isExpanded && (!collapsed || mobileOpen) && (
            <div className="mt-0.5 ml-3 space-y-0.5 border-l border-current/10 pl-3">
              {item.children.map((child) => {
                const ChildIcon = child.icon
                return (
                  <NavLink
                    key={child.id}
                    to={child.path}
                    end={child.end}
                    title={collapsed ? t(child.labelKey) : undefined}
                    onClick={onMobileClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${isActive ? 'sidebar-active' : 'text-app-muted interactive-muted'}`
                    }
                  >
                    <ChildIcon className="shrink-0" size={16} strokeWidth={1.9} />
                    <span>{t(child.labelKey)}</span>
                  </NavLink>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    // Normal item without children
    return (
      <NavLink
        key={item.id}
        to={item.path}
        end={item.end}
        title={collapsed ? t(item.labelKey) : undefined}
        onClick={onMobileClose}
        className={({ isActive }) =>
          `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${isActive ? 'sidebar-active' : 'text-app-muted interactive-muted'}`
        }
      >
        <Icon className="shrink-0" size={19} strokeWidth={1.9} />
        <span className={labelVisibility}>{t(item.labelKey)}</span>
      </NavLink>
    )
  }

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label={t('common.close')}
          className="mobile-overlay fixed inset-0 z-40 lg:hidden"
          onClick={onMobileClose}
        />
      )}
      <aside
        className={`sidebar-surface fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r px-3 py-5 shadow-sm transition-[width,transform] duration-300 lg:translate-x-0 ${collapsed ? 'lg:w-[88px]' : 'lg:w-[272px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <button
          type="button"
          onClick={() => {
            setCollapsedMenu(null)
            setAccountMenuOpen(false)
            onToggleCollapse()
          }}
          title={t(collapsed ? 'common.expandSidebar' : 'common.collapseSidebar')}
          className="collapse-trigger hidden lg:grid"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
        <div
          className={`sidebar-brand mb-5 flex min-h-12 items-center gap-3 px-1 ${collapsed ? 'lg:justify-center' : ''}`}
        >
          <div className="brand-logo grid h-11 w-11 shrink-0 place-items-center rounded-xl">
            <img src={logo} alt={t('common.systemName')} className="h-8 w-8 object-contain" />
          </div>
          <div className={`min-w-0 ${labelVisibility}`}>
            <p className="text-app text-sm font-extrabold leading-5">{t('common.systemName')}</p>
            <p className="text-app-muted mt-0.5 text-[13px]">
              {t(user?.role === 'STUDENT' ? 'common.studentArea' : 'common.adminArea')}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted ml-auto rounded-lg p-2 lg:hidden"
            onClick={onMobileClose}
          >
            <X size={20} />
          </button>
        </div>
        <nav
          className="sidebar-nav sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto"
          aria-label={t('common.managementSystem')}
        >
          {items.map(renderItem)}
        </nav>
        <div ref={accountAreaRef} className="sidebar-account-area relative mt-1 border-t pt-1">
          {accountMenuOpen && (
            <div
              className={`border-app-border bg-surface absolute bottom-11 z-20 rounded-xl border p-1.5 shadow-lg ${collapsed ? 'left-0 lg:w-52' : 'right-0 left-0'}`}
            >
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false)
                  onMobileClose()
                  onChangePasswordRequest()
                }}
                className="text-app interactive-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm font-semibold"
              >
                <span className="soft-primary grid h-7 w-7 shrink-0 place-items-center rounded-lg">
                  <KeyRound size={15} />
                </span>
                <span>{t('common.changePassword')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false)
                  onMobileClose()
                  onLogoutRequest()
                }}
                className="text-danger interactive-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm font-semibold"
              >
                <span className="soft-danger grid h-7 w-7 shrink-0 place-items-center rounded-lg">
                  <LogOut size={15} />
                </span>
                <span>{t('common.logout')}</span>
              </button>
            </div>
          )}
          <button
            type="button"
            aria-expanded={accountMenuOpen}
            aria-label={t('common.accountMenu')}
            onClick={() => {
              setCollapsedMenu(null)
              setAccountMenuOpen((current) => !current)
            }}
            className={`sidebar-account-trigger interactive-muted mt-1 flex w-full items-center gap-2 rounded-xl px-1.5 py-1 text-left ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
          >
            <div className="soft-accent grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold">
              {user?.fullName
                ? user.fullName
                    .split(' ')
                    .slice(-2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase()
                : 'SD'}
            </div>
            <div className={`min-w-0 flex-1 ${labelVisibility}`}>
              <p className="text-app truncate text-[13px] leading-4 font-semibold">
                {user?.fullName ?? t('common.administrator')}
              </p>
              <p className="text-app-muted truncate text-xs leading-4">{t(roleLabelKey)}</p>
            </div>
            {accountMenuOpen ? (
              <ChevronDown className={`text-app-muted ${labelVisibility}`} size={16} />
            ) : (
              <ChevronUp className={`text-app-muted ${labelVisibility}`} size={16} />
            )}
          </button>
        </div>
      </aside>
      {collapsed &&
        !mobileOpen &&
        collapsedMenu?.item.children &&
        createPortal(
          <div
            role="menu"
            aria-label={t(collapsedMenu.item.labelKey)}
            onMouseEnter={cancelFlyoutClose}
            onMouseLeave={closeFlyoutLater}
            className="border-app-border bg-surface fixed left-[88px] z-[70] min-w-56 rounded-xl border p-1.5 shadow-lg"
            style={{ top: collapsedMenu.top }}
          >
            <p className="text-app border-app-border border-b px-2.5 py-2 text-[13px] font-medium">
              {t(collapsedMenu.item.labelKey)}
            </p>
            <div className="mt-1 space-y-0.5">
              {collapsedMenu.item.children.map((child) => {
                const ChildIcon = child.icon
                return (
                  <NavLink
                    key={child.id}
                    role="menuitem"
                    to={child.path}
                    end={child.end}
                    onClick={() => {
                      setExpandedItem(collapsedMenu.item.id)
                      setCollapsedMenu(null)
                      onMobileClose()
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${isActive ? 'sidebar-active' : 'text-app-muted interactive-muted'}`
                    }
                  >
                    <ChildIcon className="shrink-0" size={16} strokeWidth={1.9} />
                    <span>{t(child.labelKey)}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
