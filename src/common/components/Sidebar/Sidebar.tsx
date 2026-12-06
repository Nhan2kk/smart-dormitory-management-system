import {
  Camera,
  ChevronDown,
  EllipsisVertical,
  ImageOff,
  LockKeyhole,
  LogOut,
  Settings,
  X,
} from 'lucide-react'
import { useContext, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import logo from '../../../assets/images/logo.png'
import { useAuthStore } from '../../../app/store/auth.store'
import { NotificationStoreContext } from '../../../app/store/notification.store'
import { useAvatarChange } from '../../hooks/useAvatarChange'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import type { SidebarNavigationItem, SidebarProps } from '../../types'
import './sidebar.css'
import { useChatBadge } from '../../../features/support-chat/hooks/useChatBadge'

const AUTH_ROLE_LABEL_KEYS: Record<string, string> = {
  ADMIN: 'common.roles.admin',
  ADMINISTRATOR: 'common.roles.admin',
  STUDENT: 'common.roles.student',
  EMPLOYEE: 'common.roles.staff',
  STAFF: 'common.roles.staff',
  ACCOUNTANT: 'common.roles.accountant',
  SECURITY: 'common.roles.security',
}

/** Độ rộng sidebar dọc khi thu gọn (ô 44px + lề 12px mỗi bên): menu bay mở sát mép này. */
const COMPACT_WIDTH = 68
const FLYOUT_WIDTH = 256
/** Khoảng hở giữa sidebar/thanh ngang và menu bay (có cầu nối vô hình để rê chuột không bị đóng). */
const FLYOUT_GAP = 10
/** Mục điều hướng khi thu gọn: ô vuông 44px canh giữa (chỉ biểu tượng), cả sidebar dọc lẫn dock. */
// Mục của menu tài khoản: cao 46px, icon trong ô nhỏ, hover là viên nền nhạt; Đăng xuất màu đỏ.
const ACCOUNT_ITEM =
  'account-menu-item text-app flex w-full items-center gap-3 rounded-xl px-2 text-left text-sm font-semibold disabled:opacity-60'
const COMPACT_ITEM = 'lg:mx-auto lg:size-11 lg:shrink-0 lg:justify-center lg:p-0'
const VIEWPORT_GAP = 12

/** Menu con mở dạng "bay" (sidebar thu gọn hoặc thanh ngang) và hướng trượt ra của nó. */
/** Style của menu bay: vị trí cố định + `--flyout-arrow` (toạ độ mũi tên trỏ vào nút nhóm). */
type FlyoutStyle = CSSProperties & { '--flyout-arrow': string }

/** Tooltip tên mục khi chỉ còn biểu tượng (sidebar thu gọn / dock thu gọn). */
type TooltipState = {
  label: string
  style: CSSProperties
  direction: FlyoutState['direction']
}

type FlyoutState = {
  item: SidebarNavigationItem
  style: FlyoutStyle
  direction: 'left' | 'right' | 'down' | 'up'
}

export function Sidebar({
  items,
  mobileOpen,
  collapsed,
  position,
  onMobileClose,
  onChangePasswordRequest,
  onLogoutRequest,
}: SidebarProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const avatar = useAvatarChange()
  const supportUnread = useChatBadge(false)
  // Số thông báo chưa đọc hiện trên nhóm "Thông báo" (không có provider thì bỏ qua).
  const notifyUnread = useContext(NotificationStoreContext)?.unreadCount ?? 0
  const location = useLocation()
  // A nested route may match several links; only the most specific leaf wins.
  const activeItem = items
    .flatMap((item) => (item.children?.length ? item.children : [item]))
    .filter(
      (item) =>
        location.pathname === item.path ||
        (!item.end && location.pathname.startsWith(`${item.path}/`)),
    )
    .sort((a, b) => b.path.length - a.path.length)[0]
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  // Trên/dưới chỉ là thanh ngang ở màn rộng; màn nhỏ vẫn dùng ngăn kéo dọc.
  const horizontal = isDesktop && (position === 'top' || position === 'bottom')
  const side = position === 'right' ? 'right' : 'left'
  // Thanh dưới là dock nổi canh giữa (như thanh tab của mobile): chỉ logo, các mục và avatar.
  const dock = horizontal && position === 'bottom'
  const roleLabelKey = user?.role
    ? (AUTH_ROLE_LABEL_KEYS[user.role.toUpperCase()] ?? 'common.roles.user')
    : 'common.roles.user'
  // `sidebar-label` hiện dần mỗi lần nhãn xuất hiện lại (mở rộng sidebar).
  // Sidebar dọc: nhãn không bị gỡ khi thu gọn mà mờ dần (CSS theo data-collapsed) và không xuống dòng,
  // để lúc thu/giãn chỉ có độ rộng chạy, không có gì nhảy bố cục.
  const labelVisibility = horizontal
    ? `sidebar-label ${collapsed ? 'lg:hidden' : ''}`
    : 'sidebar-label whitespace-nowrap'
  const compactItem = horizontal && collapsed ? COMPACT_ITEM : ''
  // Nhãn tên/vai trò của logo và tài khoản: ẩn hẳn trong dock để dock gọn.
  const identityVisibility = dock ? 'hidden' : labelVisibility
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [expandedItem, setExpandedItem] = useState<string | null>(
    () =>
      items.find((item) => item.children?.some((child) => child.id === activeItem?.id))?.id ?? null,
  )
  const [flyout, setFlyout] = useState<FlyoutState | null>(null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  // Chỉ còn biểu tượng (không thấy nhãn): mục không có menu con hiện tooltip khi rê chuột/focus.
  const iconOnly = collapsed && isDesktop && !mobileOpen
  const flyoutCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const accountAreaRef = useRef<HTMLDivElement | null>(null)
  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .slice(-2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
    : 'SD'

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
    flyoutCloseTimer.current = setTimeout(() => setFlyout(null), 140)
  }

  /** Tooltip nằm cạnh mục (sidebar dọc) hoặc dưới/trên mục (thanh ngang), canh giữa theo mục. */
  const showTooltip = (label: string, target: HTMLElement) => {
    if (!iconOnly) return
    cancelFlyoutClose()
    setFlyout(null)
    const rect = target.getBoundingClientRect()
    if (horizontal) {
      const left = rect.left + rect.width / 2
      setTooltip({
        label,
        direction: position === 'top' ? 'down' : 'up',
        style:
          position === 'top'
            ? { left, top: rect.bottom + FLYOUT_GAP }
            : { left, bottom: window.innerHeight - rect.top + FLYOUT_GAP },
      })
    } else {
      const top = rect.top + rect.height / 2
      const edge = COMPACT_WIDTH + FLYOUT_GAP
      setTooltip({
        label,
        direction: side === 'right' ? 'left' : 'right',
        style: side === 'right' ? { right: edge, top } : { left: edge, top },
      })
    }
  }
  const hideTooltip = () => setTooltip(null)

  /** Mở menu bay cạnh nút nhóm: bên cạnh sidebar dọc, hoặc dưới/trên thanh ngang. */
  const showFlyout = (item: SidebarNavigationItem, target: HTMLElement) => {
    cancelFlyoutClose()
    setTooltip(null)
    const rect = target.getBoundingClientRect()
    // Thẻ đầu menu ~64px, mỗi mục ~46px, đệm 16px: dùng để giữ menu trong màn hình.
    const estimatedHeight = 84 + (item.children?.length ?? 0) * 46
    if (horizontal) {
      const left = Math.max(
        VIEWPORT_GAP,
        Math.min(rect.left - 8, window.innerWidth - FLYOUT_WIDTH - VIEWPORT_GAP),
      )
      // Mũi tên chỉ vào giữa nút nhóm dù menu bị đẩy vào trong màn hình.
      const arrow = `${Math.round(rect.left + rect.width / 2 - left)}px`
      setFlyout({
        item,
        direction: position === 'top' ? 'down' : 'up',
        style: {
          left,
          ...(position === 'top'
            ? { top: rect.bottom + FLYOUT_GAP }
            : { bottom: window.innerHeight - rect.top + FLYOUT_GAP }),
          '--flyout-arrow': arrow,
        },
      })
    } else {
      const top = Math.max(
        VIEWPORT_GAP,
        Math.min(rect.top - 6, window.innerHeight - estimatedHeight - VIEWPORT_GAP),
      )
      const edge = COMPACT_WIDTH + FLYOUT_GAP
      setFlyout({
        item,
        // Menu bay trượt ra từ mép sidebar: sidebar phải thì trượt sang trái.
        direction: side === 'right' ? 'left' : 'right',
        style: {
          ...(side === 'right' ? { right: edge } : { left: edge }),
          top,
          '--flyout-arrow': `${Math.round(rect.top + rect.height / 2 - top)}px`,
        },
      })
    }
    setAccountMenuOpen(false)
  }

  // Nhóm cha sáng khi mục con cụ thể nhất đang mở thuộc nhóm đó (không so tiền tố đường dẫn, vì
  // /utilities/room-bills cũng bắt đầu bằng /utilities của nhóm khác).
  const isParentActive = (item: SidebarNavigationItem): boolean =>
    item.children?.some((child) => child.id === activeItem?.id) ?? false

  const renderItem = (item: SidebarNavigationItem) => {
    const Icon = item.icon

    // Item with children = collapsible parent group
    if (item.children && item.children.length > 0) {
      const isExpanded = expandedItem === item.id
      const parentActive = isParentActive(item)
      // Thanh ngang và sidebar thu gọn đều mở menu con dạng bay thay vì xổ xuống tại chỗ.
      const usesFlyout = horizontal || (collapsed && !mobileOpen)

      return (
        <div
          key={item.id}
          className={horizontal ? 'shrink-0' : undefined}
          onMouseLeave={usesFlyout ? closeFlyoutLater : undefined}
        >
          <button
            type="button"
            aria-expanded={usesFlyout ? flyout?.item.id === item.id : isExpanded}
            aria-haspopup={usesFlyout ? 'menu' : undefined}
            title={horizontal && collapsed ? t(item.labelKey) : undefined}
            onMouseEnter={(event) => {
              if (usesFlyout) showFlyout(item, event.currentTarget)
            }}
            onClick={(event) => {
              if (usesFlyout) {
                showFlyout(item, event.currentTarget)
                return
              }
              toggleExpanded(item.id)
            }}
            className={`relative flex items-center gap-3 rounded-xl text-[13px] font-medium transition ${horizontal ? 'px-3 py-2 whitespace-nowrap' : 'sidebar-link is-group w-full px-3 py-2.5'} ${compactItem} ${parentActive ? 'sidebar-active' : 'text-app-muted interactive-muted'} ${isExpanded && !usesFlyout ? 'is-expanded' : ''} ${usesFlyout && flyout?.item.id === item.id ? 'is-flyout-open' : ''}`}
          >
            <Icon className="shrink-0" size={19} strokeWidth={1.9} />
            <span
              className={`text-left font-medium ${horizontal ? '' : 'flex-1'} ${labelVisibility}`}
            >
              {t(item.labelKey)}
            </span>
            {item.id === 'notifications' && notifyUnread > 0 && (
              <span className="sidebar-count" aria-label={String(notifyUnread)}>
                {Math.min(notifyUnread, 99)}
              </span>
            )}
            {/* Mũi tên xoay khi mở/đóng; luôn hiện trên mobile, ẩn khi sidebar thu gọn. */}
            <ChevronDown
              size={14}
              className={`sidebar-chevron shrink-0 ${horizontal && collapsed ? 'lg:hidden' : ''} ${(usesFlyout ? flyout?.item.id === item.id : isExpanded) !== (position === 'bottom' && horizontal) ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Thu gọn: nhóm đang mở hiện các chấm của menu con dưới biểu tượng (bấm để chuyển trang). */}
          {!horizontal && collapsed && !mobileOpen && parentActive && (
            <div className="sidebar-mini-tree hidden lg:flex">
              {item.children.map((child) => (
                <NavLink
                  key={child.id}
                  to={child.path}
                  end={child.end || activeItem?.id !== child.id}
                  aria-label={t(child.labelKey)}
                  onMouseEnter={(event) => showTooltip(t(child.labelKey), event.currentTarget)}
                  onMouseLeave={hideTooltip}
                  onClick={hideTooltip}
                  className={({ isActive }) => `sidebar-mini-dot ${isActive ? 'is-active' : ''}`}
                >
                  <span aria-hidden="true" />
                </NavLink>
              ))}
            </div>
          )}

          {/* Menu con: luôn render để trượt mở/đóng; `inert` chặn tab vào khi đang đóng. */}
          {!horizontal && (
            <div
              className={`sidebar-submenu ${isExpanded && (!collapsed || mobileOpen) ? 'is-open' : ''}`}
              inert={!isExpanded || (collapsed && !mobileOpen)}
            >
              <div>
                {/* Dạng cây: đường dọc nối các chấm, mục đang mở là viên nhấn sáng. */}
                <div className="sidebar-tree">
                  {item.children.map((child, index) => (
                    <NavLink
                      key={child.id}
                      to={child.path}
                      end={child.end || activeItem?.id !== child.id}
                      onClick={onMobileClose}
                      style={{ '--item-index': index } as CSSProperties}
                      className={({ isActive }) =>
                        `sidebar-tree-item ${isActive ? 'is-active' : ''}`
                      }
                    >
                      <span className="sidebar-tree-dot" aria-hidden="true" />
                      <span className="truncate">{t(child.labelKey)}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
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
        end={item.end || activeItem?.id !== item.id}
        aria-label={iconOnly ? t(item.labelKey) : undefined}
        onMouseEnter={(event) => showTooltip(t(item.labelKey), event.currentTarget)}
        onMouseLeave={hideTooltip}
        onFocus={(event) => showTooltip(t(item.labelKey), event.currentTarget)}
        onBlur={hideTooltip}
        onClick={() => {
          hideTooltip()
          onMobileClose()
        }}
        className={({ isActive }) =>
          `relative flex items-center gap-3 rounded-xl text-[13px] font-medium transition ${horizontal ? 'shrink-0 px-3 py-2 whitespace-nowrap' : 'sidebar-link px-3 py-2.5'} ${compactItem} ${isActive ? 'sidebar-active' : 'text-app-muted interactive-muted'}`
        }
      >
        <Icon className="shrink-0" size={19} strokeWidth={1.9} />
        <span className={labelVisibility}>{t(item.labelKey)}</span>
        {item.id === 'support-chat' && supportUnread > 0 && (
          <span className="sidebar-count">{Math.min(supportUnread, 99)}</span>
        )}
      </NavLink>
    )
  }

  const brand = (
    <>
      <div className="brand-logo grid h-11 w-11 shrink-0 place-items-center rounded-xl">
        <img src={logo} alt={t('common.systemName')} className="h-8 w-8 object-contain" />
      </div>
      <div
        className={`${horizontal ? 'min-w-0' : 'sidebar-brand-text w-[150px] shrink-0'} ${identityVisibility}`}
      >
        <p className="text-app text-sm leading-5 font-extrabold">{t('common.systemName')}</p>
        <p className="text-app-muted mt-0.5 text-[13px]">
          {t(user?.role === 'STUDENT' ? 'common.studentArea' : 'common.adminArea')}
        </p>
      </div>
    </>
  )

  // Vị trí menu tài khoản: phía trên nút (sidebar dọc, thanh dưới) hoặc phía dưới (thanh trên).
  const accountMenuPlacement = horizontal
    ? position === 'top'
      ? 'top-full right-0 mt-2 w-56 origin-top'
      : 'bottom-full right-0 mb-2 w-56'
    : `bottom-full mb-2 ${collapsed ? (side === 'right' ? 'right-0 lg:w-52' : 'left-0 lg:w-52') : 'right-0 left-0'}`

  const account = (
    <div
      ref={accountAreaRef}
      className={`sidebar-account-area relative ${horizontal ? 'shrink-0' : 'z-10 mt-2'}`}
    >
      {accountMenuOpen && (
        <div
          role="menu"
          data-direction={horizontal && position === 'top' ? 'down' : 'up'}
          className={`sidebar-account-menu border-app-border bg-surface absolute z-20 rounded-2xl border p-2 shadow-lg ${accountMenuPlacement}`}
        >
          <button
            type="button"
            role="menuitem"
            disabled={avatar.busy}
            onClick={() => {
              setAccountMenuOpen(false)
              avatar.pick()
            }}
            className={ACCOUNT_ITEM}
          >
            <span className="account-menu-icon">
              <Camera size={18} />
            </span>
            <span>{avatar.busy ? t('avatar.uploading') : t('avatar.change')}</span>
          </button>
          {avatar.avatarUrl && (
            <button
              type="button"
              role="menuitem"
              disabled={avatar.busy}
              onClick={() => {
                setAccountMenuOpen(false)
                void avatar.remove()
              }}
              className={ACCOUNT_ITEM}
            >
              <span className="account-menu-icon">
                <ImageOff size={18} />
              </span>
              <span>{t('avatar.remove')}</span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAccountMenuOpen(false)
              onMobileClose()
              onChangePasswordRequest()
            }}
            className={ACCOUNT_ITEM}
          >
            <span className="account-menu-icon">
              <LockKeyhole size={18} />
            </span>
            <span>{t('common.changePassword')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAccountMenuOpen(false)
              onMobileClose()
              void navigate(ROUTE_PATHS.preferences)
            }}
            className={ACCOUNT_ITEM}
          >
            <span className="account-menu-icon">
              <Settings size={18} />
            </span>
            <span>{t('common.settings')}</span>
          </button>
          <div role="separator" className="account-menu-divider" />
          <button
            type="button"
            role="menuitem"
            data-tone="danger"
            onClick={() => {
              setAccountMenuOpen(false)
              onMobileClose()
              onLogoutRequest()
            }}
            className={ACCOUNT_ITEM}
          >
            <span className="account-menu-icon">
              <LogOut size={18} />
            </span>
            <span>{t('common.logout')}</span>
          </button>
        </div>
      )}
      <button
        type="button"
        aria-expanded={accountMenuOpen}
        aria-label={t('common.accountMenu')}
        onMouseEnter={(event) =>
          showTooltip(user?.fullName ?? t('common.administrator'), event.currentTarget)
        }
        onMouseLeave={hideTooltip}
        onFocus={(event) =>
          showTooltip(user?.fullName ?? t('common.administrator'), event.currentTarget)
        }
        onBlur={hideTooltip}
        onClick={() => {
          setFlyout(null)
          hideTooltip()
          setAccountMenuOpen((current) => !current)
        }}
        className={`sidebar-account-trigger interactive-muted flex items-center text-left ${horizontal ? 'max-w-60 gap-2 rounded-xl px-1.5 py-1' : 'sidebar-account-card w-full gap-3 rounded-2xl p-2.5'} ${horizontal && collapsed ? 'lg:justify-center lg:p-1' : ''}`}
      >
        {avatar.avatarUrl ? (
          <img
            src={avatar.avatarUrl}
            alt={user?.fullName ?? ''}
            className={`sidebar-account-avatar shrink-0 rounded-full object-cover ${horizontal ? 'h-8 w-8' : 'h-10 w-10'}`}
          />
        ) : (
          <div
            className={`sidebar-account-avatar soft-accent grid shrink-0 place-items-center rounded-full text-[13px] font-bold ${horizontal ? 'h-8 w-8' : 'h-10 w-10'}`}
          >
            {initials}
          </div>
        )}
        <div className={`min-w-0 flex-1 ${identityVisibility}`}>
          <p
            className={`text-app truncate font-semibold ${horizontal ? 'text-[13px] leading-4' : 'text-sm leading-5'}`}
          >
            {user?.fullName ?? t('common.administrator')}
          </p>
          <p className="text-app-muted truncate text-xs leading-4">{t(roleLabelKey)}</p>
        </div>
        {horizontal ? (
          <ChevronDown
            className={`sidebar-chevron text-app-muted ${identityVisibility} ${accountMenuOpen !== (position === 'top') ? '' : 'rotate-180'}`}
            size={16}
          />
        ) : (
          <EllipsisVertical className={`text-app-muted shrink-0 ${identityVisibility}`} size={18} />
        )}
      </button>
    </div>
  )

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
      {horizontal ? (
        <aside
          data-position={position}
          className={`sidebar-surface sidebar-shell fixed z-50 flex h-16 items-center gap-3 ${dock ? 'sidebar-dock bottom-3 left-1/2 w-max max-w-[calc(100%-24px)] -translate-x-1/2 rounded-2xl border px-2.5 shadow-xl' : 'inset-x-0 top-0 border-b px-4 shadow-sm'}`}
        >
          <div className="sidebar-brand flex shrink-0 items-center gap-3">{brand}</div>
          {dock && <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/15" />}
          <nav
            className="sidebar-nav sidebar-scroll sidebar-scroll-x flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
            aria-label={t('common.managementSystem')}
            // Lăn chuột dọc để cuộn ngang khi các mục không vừa một hàng.
            onWheel={(event) => {
              if (Math.abs(event.deltaY) > Math.abs(event.deltaX))
                event.currentTarget.scrollLeft += event.deltaY
              setFlyout(null)
            }}
          >
            {items.map(renderItem)}
          </nav>
          {dock && <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/15" />}
          {account}
        </aside>
      ) : (
        <aside
          data-position={side}
          data-layout="vertical"
          data-collapsed={iconOnly || undefined}
          className={`sidebar-surface sidebar-shell fixed inset-y-0 z-50 flex w-[272px] flex-col overflow-clip px-3 py-5 shadow-sm lg:translate-x-0 ${side === 'right' ? 'right-0 border-l' : 'left-0 border-r'} ${collapsed ? 'lg:w-[68px]' : 'lg:w-[272px]'} ${mobileOpen ? 'translate-x-0' : side === 'right' ? 'translate-x-full' : '-translate-x-full'}`}
        >
          {/* Trang trí: mảng sáng góc trên và sóng sáng ở chân, cùng màu hệ thống. */}
          <div aria-hidden="true" className="sidebar-glow-top pointer-events-none absolute" />
          <div
            aria-hidden="true"
            className="sidebar-scene pointer-events-none absolute bottom-0 left-0 w-[272px]"
          >
            <svg className="sidebar-scene-waves" viewBox="0 0 272 120" preserveAspectRatio="none">
              <path d="M0 78 C 70 60 120 104 190 70 C 226 52 252 46 272 50 L272 120 L0 120 Z" />
              <path d="M0 104 C 80 84 150 118 214 92 C 240 82 258 80 272 82 L272 120 L0 120 Z" />
              <path className="sidebar-scene-line" d="M60 120 C 120 92 180 70 272 56" />
            </svg>
          </div>
          <div className="sidebar-brand relative z-10 mb-5 flex min-h-12 items-center gap-3">
            {brand}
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
            className="sidebar-nav sidebar-scroll relative z-10 min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto"
            aria-label={t('common.managementSystem')}
          >
            {items.map(renderItem)}
          </nav>
          {account}
        </aside>
      )}
      {tooltip &&
        iconOnly &&
        createPortal(
          <div
            key={tooltip.label}
            role="tooltip"
            data-direction={tooltip.direction}
            className="sidebar-tooltip fixed z-[75] rounded-lg px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap"
            style={tooltip.style}
          >
            {tooltip.label}
          </div>,
          document.body,
        )}
      {(horizontal || (collapsed && !mobileOpen)) &&
        flyout?.item.children &&
        createPortal(
          <div
            key={flyout.item.id}
            role="menu"
            aria-label={t(flyout.item.labelKey)}
            data-direction={flyout.direction}
            onMouseEnter={cancelFlyoutClose}
            onMouseLeave={closeFlyoutLater}
            className="sidebar-flyout fixed z-[70] w-64 rounded-2xl p-2"
            style={flyout.style}
          >
            {/* Thẻ đầu: biểu tượng nhóm + tên + số mục, sóng nhạt trang trí theo màu hệ thống. */}
            <div className="sidebar-flyout-head relative flex items-center gap-3 overflow-hidden rounded-xl p-2.5">
              <svg
                aria-hidden="true"
                className="sidebar-flyout-wave pointer-events-none absolute right-0 bottom-0 h-full w-3/5"
                viewBox="0 0 160 80"
                preserveAspectRatio="none"
              >
                <path d="M0 80 C 40 62 70 66 100 44 C 122 28 140 18 160 16 L160 80 Z" />
                <path d="M30 80 C 70 70 110 72 160 46 L160 80 Z" />
              </svg>
              <span className="sidebar-flyout-badge relative grid size-10 shrink-0 place-items-center rounded-xl">
                <flyout.item.icon size={18} strokeWidth={2} aria-hidden="true" />
              </span>
              <div className="relative min-w-0">
                <p className="sidebar-flyout-title truncate text-sm leading-5 font-bold">
                  {t(flyout.item.labelKey)}
                </p>
                <p className="sidebar-flyout-count text-xs font-semibold">
                  {t('common.itemCount', { count: flyout.item.children.length })}
                </p>
              </div>
            </div>
            <div className="mt-1 flex flex-col">
              {flyout.item.children.map((child, index) => {
                const ChildIcon = child.icon
                return (
                  <NavLink
                    key={child.id}
                    role="menuitem"
                    to={child.path}
                    end={child.end || activeItem?.id !== child.id}
                    style={{ '--item-index': index } as CSSProperties}
                    onClick={() => {
                      setExpandedItem(flyout.item.id)
                      setFlyout(null)
                      onMobileClose()
                    }}
                    className={({ isActive }) =>
                      `sidebar-flyout-item flex items-center gap-3 rounded-lg px-1.5 py-1.5 text-[13px] font-semibold ${isActive ? 'is-active' : ''}`
                    }
                  >
                    <span className="sidebar-flyout-icon grid size-8 shrink-0 place-items-center rounded-lg">
                      <ChildIcon size={16} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{t(child.labelKey)}</span>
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
