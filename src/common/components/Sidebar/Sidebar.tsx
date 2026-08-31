import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, LogOut, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation, useNavigate } from 'react-router'
import logo from '../../../assets/images/logo.png'
import { useAuthStore } from '../../../app/store/auth.store'
import type { SidebarNavigationItem, SidebarProps } from '../../types'

export function Sidebar({
  items,
  mobileOpen,
  collapsed,
  onMobileClose,
  onToggleCollapse,
  onLogoutRequest,
}: SidebarProps) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()
  const labelVisibility = collapsed ? 'lg:hidden' : ''
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)

  // Track which parent items have their sub-menu expanded
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => {
    // Auto-expand parent if a child is currently active
    const active = new Set<string>()
    items.forEach((item) => {
      if (
        item.children?.some(
          (child) => location.pathname === child.path || location.pathname.startsWith(child.path),
        )
      ) {
        active.add(item.id)
      }
    })
    return active
  })

  const toggleExpanded = (id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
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
      const isExpanded = expandedItems.has(item.id)
      const parentActive = isParentActive(item)

      return (
        <div key={item.id}>
          <button
            type="button"
            title={collapsed ? t(item.labelKey) : undefined}
            onClick={() => {
              if (collapsed) {
                void navigate(item.children![0]!.path)
                onMobileClose()
                return
              }
              toggleExpanded(item.id)
            }}
            className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${parentActive ? 'sidebar-active font-bold' : 'text-app-muted interactive-muted'}`}
          >
            <Icon className="shrink-0" size={19} strokeWidth={1.9} />
            <span className={`flex-1 text-left ${labelVisibility}`}>{t(item.labelKey)}</span>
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
          {isExpanded && !collapsed && (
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
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive ? 'sidebar-active font-bold' : 'text-app-muted interactive-muted'}`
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
          `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${collapsed ? 'lg:justify-center lg:px-2' : ''} ${isActive ? 'sidebar-active font-bold' : 'text-app-muted interactive-muted'}`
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
        className={`sidebar-surface border-app-border fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r px-3 py-5 shadow-sm transition-[width,transform] duration-300 lg:translate-x-0 ${collapsed ? 'lg:w-[88px]' : 'lg:w-[272px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          title={t(collapsed ? 'common.expandSidebar' : 'common.collapseSidebar')}
          className="collapse-trigger hidden lg:grid"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
        <div
          className={`mb-5 flex min-h-12 items-center gap-3 px-1 ${collapsed ? 'lg:justify-center' : ''}`}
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
          className="app-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto"
          aria-label={t('common.managementSystem')}
        >
          {items.map(renderItem)}
        </nav>
        <div className="border-app-border relative mt-2 border-t pt-2">
          {accountMenuOpen && (
            <div
              className={`border-app-border bg-surface absolute bottom-12 z-20 rounded-lg border p-1.5 shadow-lg ${collapsed ? 'left-0 lg:w-52' : 'right-0 left-0'}`}
            >
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false)
                  onMobileClose()
                  onLogoutRequest()
                }}
                className="soft-danger flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm font-semibold"
              >
                <LogOut size={17} />
                <span>{t('common.logout')}</span>
              </button>
            </div>
          )}
          <button
            type="button"
            aria-expanded={accountMenuOpen}
            aria-label={t('common.accountMenu')}
            onClick={() => setAccountMenuOpen((current) => !current)}
            className={`interactive-muted mt-2 flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
          >
            <div className="soft-accent grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold">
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
              <p className="text-app truncate text-sm font-semibold">
                {user?.fullName ?? t('common.administrator')}
              </p>
              <p className="text-app-muted truncate text-[13px]">
                {user?.role ?? t('common.administrator')}
              </p>
            </div>
            {accountMenuOpen ? (
              <ChevronDown className={`text-app-muted ${labelVisibility}`} size={16} />
            ) : (
              <ChevronUp className={`text-app-muted ${labelVisibility}`} size={16} />
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
