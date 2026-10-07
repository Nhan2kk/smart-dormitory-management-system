/** Màu nền sidebar đang hiển thị (theo cài đặt giao diện), dạng #rrggbb; null nếu chưa có. */
export function getSidebarAccentColor(): string | null {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--app-sidebar-dark')
    .trim()
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : null
}
