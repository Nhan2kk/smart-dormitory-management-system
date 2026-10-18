import { LayoutDashboard } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import { wallpaperUrl } from '../../../common/constants/wallpapers'

const ITEM_WIDTHS = ['w-10', 'w-14', 'w-12', 'w-9']

/**
 * Bản xem trước trực tiếp: một cửa sổ thu nhỏ dùng đúng màu sidebar, màu nền, màu chữ, vị trí và
 * trạng thái thu gọn đang chọn. Thanh điều hướng trượt mượt sang vị trí mới khi đổi tùy chọn.
 */
export function AppearancePreview() {
  const { t } = useTranslation()
  const { appearance } = useTheme()
  const { sidebarPosition: position, sidebarCollapsed: collapsed, transparentMode } = appearance
  const vertical = position === 'left' || position === 'right'
  const direction = {
    left: 'flex-row',
    right: 'flex-row-reverse',
    top: 'flex-col',
    bottom: 'flex-col-reverse',
  }[position]

  return (
    <div
      className={`border-app-border bg-canvas relative isolate flex h-56 overflow-hidden rounded-xl border shadow-inner ${direction}`}
    >
      {/* Chế độ trong suốt: bản thu nhỏ của ảnh nền mờ phía sau. */}
      {transparentMode && (
        <span
          aria-hidden="true"
          className="app-wallpaper app-wallpaper-preview"
          style={{ backgroundImage: `url("${wallpaperUrl(appearance.wallpaper, 480)}")` }}
        />
      )}
      <div
        className={`sidebar-surface flex shrink-0 gap-2 p-2.5 transition-[width,height] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${vertical ? `flex-col ${collapsed ? 'w-11 items-center' : 'w-32'}` : 'h-11 flex-row items-center'}`}
      >
        <div className="grid size-6 shrink-0 place-items-center rounded-md bg-white/15">
          <LayoutDashboard size={14} aria-hidden="true" />
        </div>
        {vertical && !collapsed && (
          <div className="sidebar-label truncate text-[10px] font-semibold text-white">
            {t('preferences.previewNavigation')}
          </div>
        )}
        <div className={`flex gap-1.5 ${vertical ? 'mt-1 flex-col' : 'min-w-0 flex-1'}`}>
          {ITEM_WIDTHS.map((width, index) => (
            <span
              key={width}
              className={`flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 ${index === 0 ? 'bg-white' : 'bg-white/10'} ${vertical && !collapsed ? 'w-full' : ''}`}
            >
              <span
                className={`size-2 shrink-0 rounded-sm ${index === 0 ? 'bg-[var(--sidebar-deep)]' : 'bg-white/70'}`}
              />
              {!collapsed && (
                <span
                  className={`h-1.5 rounded-full ${width} ${index === 0 ? 'bg-[var(--sidebar-deep)]/60' : 'bg-white/50'}`}
                />
              )}
            </span>
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3">
        <div className="bg-surface text-app rounded-md px-2 py-1.5 text-[11px] font-semibold">
          {t('preferences.previewHeading')}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="bg-surface flex h-12 items-center justify-center rounded-md">
              <span className="text-app text-xs font-bold">{item}</span>
            </div>
          ))}
        </div>
        <div className="bg-surface text-app-muted flex-1 rounded-md px-2 py-1.5 text-[10px]">
          {t('preferences.previewCaption')}
        </div>
      </div>
    </div>
  )
}
