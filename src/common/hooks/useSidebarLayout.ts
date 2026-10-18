import { useTheme } from '../../app/store/theme.store'

/** Khoảng chừa cho vùng nội dung theo vị trí/độ rộng sidebar (chỉ áp dụng từ `lg`). */
const CONTENT_OFFSET = {
  left: { expanded: 'lg:pl-[272px]', collapsed: 'lg:pl-[68px]' },
  right: { expanded: 'lg:pr-[272px]', collapsed: 'lg:pr-[68px]' },
  top: { expanded: 'lg:pt-16', collapsed: 'lg:pt-16' },
  // Dock dưới cao 64px, cách đáy 12px, thêm 12px khoảng thở cho nội dung.
  bottom: { expanded: 'lg:pb-[88px]', collapsed: 'lg:pb-[88px]' },
} as const

/**
 * Trạng thái sidebar dùng chung cho các layout: thu gọn/mở rộng và vị trí lấy từ cấu hình giao diện
 * (đổi được ở trang Cài đặt hoặc nút thu gọn trên sidebar), kèm class chừa chỗ cho vùng nội dung.
 */
export function useSidebarLayout() {
  const { appearance, setAppearance } = useTheme()
  const collapsed = appearance.sidebarCollapsed
  const position = appearance.sidebarPosition
  return {
    collapsed,
    position,
    toggleCollapsed: () => setAppearance({ ...appearance, sidebarCollapsed: !collapsed }),
    contentClassName: `transition-[padding] duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${CONTENT_OFFSET[position][collapsed ? 'collapsed' : 'expanded']}`,
  }
}
