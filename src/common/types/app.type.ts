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
  /** Hiệu ứng giao diện: chuyển cảnh, mờ nền (glass), dải màu, hover. */
  animations: boolean
  glass: boolean
  gradients: boolean
  hoverEffects: boolean
  /** Khả năng truy cập: tương phản cao, giảm chuyển động, phông dễ đọc, viền focus rõ. */
  highContrast: boolean
  reduceMotion: boolean
  readableFont: boolean
  strongFocus: boolean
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
  | '/registrations/applications'
  | '/settings/access-control'
  | '/settings/audit-logs'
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
  | '/management/iot-incidents'
