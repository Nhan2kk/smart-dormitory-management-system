import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import logo from '../../../assets/images/logo.png'
import { useAuthStore } from '../../../app/store/auth.store'
import type { SidebarNavigationItem, SidebarProps } from '../../types'

export function Sidebar({
  items,
  reportItem,
  mobileOpen,
  collapsed,
  onMobileClose,
  onToggleCollapse,
}: SidebarProps) {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const labelVisibility = collapsed ? 'lg:hidden' : ''
  const ReportIcon = reportItem?.icon
  const renderItem = (item: SidebarNavigationItem) => {
    const Icon = item.icon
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
            <p className="text-app-muted mt-0.5 text-[11px]">{t('common.adminArea')}</p>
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
        <div className="border-app-border mt-4 border-t pt-4">
          {reportItem && ReportIcon && (
            <NavLink
              to={reportItem.path}
              title={collapsed ? t(reportItem.labelKey) : undefined}
              onClick={onMobileClose}
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition ${isActive ? 'sidebar-active' : 'brand-action'}`
              }
            >
              <ReportIcon className="shrink-0" size={18} />
              <span className={labelVisibility}>{t(reportItem.labelKey)}</span>
            </NavLink>
          )}
          <div
            className={`mt-4 flex items-center gap-3 px-2 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
          >
            <div className="soft-accent grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold">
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
              <p className="text-app-muted truncate text-xs">
                {user?.role ?? t('common.administrator')}
              </p>
            </div>
            <ChevronDown className={`text-app-muted ${labelVisibility}`} size={16} />
          </div>
        </div>
      </aside>
    </>
  )
}
