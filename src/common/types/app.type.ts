export type ToastLeaveDirection = 1 | -1
export type Toast = {
  id: number
  message: string
  type: 'success' | 'warning' | 'error'
  leaving?: boolean
  leaveDirection?: ToastLeaveDirection
}
export type AppStore = {
  toasts: Toast[]
  notify: (message: string, type?: Toast['type']) => void
  dismissToast: (id: number, direction?: ToastLeaveDirection) => void
}
export type Theme = 'light' | 'dark'
export type FontFamilyOption = 'inter' | 'be-vietnam' | 'roboto'
export type FontSizeOption = 'small' | 'medium' | 'large'
/** Độ trong của chế độ trong suốt (càng "clear" nền ảnh càng lộ rõ). */
export type TransparencyLevel = 'soft' | 'medium' | 'clear'
/** Ảnh nền của chế độ trong suốt (giống ứng dụng mobile). */
export type WallpaperName = 'lobby' | 'campus' | 'dorm' | 'room'
/** Vị trí thanh điều hướng trên màn rộng (màn nhỏ luôn là ngăn kéo trượt từ cạnh bên). */
export type SidebarPosition = 'left' | 'right' | 'top' | 'bottom'
export type Appearance = {
  sidebarColor: string
  sidebarGradient: boolean
  sidebarGradientStart: string | null
  sidebarGradientEnd: string | null
  lightCanvas: string | null
  darkCanvas: string | null
  lightText: string | null
  darkText: string | null
  /** Phông chữ và cỡ chữ toàn trang. */
  fontFamily: FontFamilyOption
  fontSize: FontSizeOption
  /** Chế độ trong suốt (như mobile): ảnh nền mờ toàn màn hình, thẻ và thanh điều hướng bán trong suốt. */
  transparentMode: boolean
  transparencyLevel: TransparencyLevel
  wallpaper: WallpaperName
  /** Thanh điều hướng: thu gọn (chỉ biểu tượng) và vị trí trên màn rộng. */
  sidebarCollapsed: boolean
  sidebarPosition: SidebarPosition
}
export type ThemeContextValue = {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  appearance: Appearance
  setAppearance: (appearance: Appearance) => void
  resetAppearance: () => void
}
export type SupportedLanguage = 'vi' | 'en'
export type RequestStatus = 'idle' | 'loading' | 'success' | 'error'
export type AppRoutePath =
  | '/management/support-chat'
  | '/management/support-chat/settings'
  | '/student?supportChat=1'
  | '/chat'
  | '/settings/employees'
  | '/help'
  | '/student/help'
  | '/'
  | '/login'
  | '/forgot-password'
  | '/forbidden'
  | '/preferences'
  | '/dashboard'
  | '/students'
  | '/facilities/rooms'
  | '/facilities'
  | '/facilities/buildings'
  | '/facilities/floors'
  | '/facilities/assets'
  | '/utilities'
  | '/utilities/room-bills'
  | '/utilities/tariffs'
  | '/iot-devices'
  | '/ai-alerts'
  | '/assistant'
  | '/payments'
  | '/reports'
  | '/reports/occupancy'
  | '/reports/rooms'
  | '/reports/utilities'
  | '/reports/debts'
  | '/reports/revenue'
  | '/records'
  | '/requests'
  | '/requests/room-transfers'
  | '/requests/room-checkouts'
  | '/requests/refund-logs'
  | '/requests/support-maintenance'
  | '/registrations/campaigns'
  | '/registrations/stay-terms'
  | '/registrations/applications'
  | '/settings/access-control'
  | '/settings/audit-logs'
  | '/settings/observability'
  | '/settings/anomaly-model'
  | '/settings/regulations'
  | '/settings/chat-ai'
  | '/notifications'
  | '/notifications/manage'
  | '/notifications/new'
  | '/student'
  | '/student/preferences'
  | '/student/register-dorm'
  | '/student/check-in'
  | '/student/debts'
  | '/student/profile'
  | '/student/requests'
  | '/student/notifications'
  | '/student/residency-record'
  | '/student/utilities'
  | '/student/room-utility-bills'
  | '/student/assistant'
  | '/student/regulations'
  | '/management/iot-incidents'
