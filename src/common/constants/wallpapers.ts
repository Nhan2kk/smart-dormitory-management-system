import type { WallpaperName } from '../types'

/**
 * Ảnh nền của chế độ trong suốt, cùng bộ ảnh với ứng dụng mobile (Unsplash, giấy phép Unsplash).
 * Giá trị là mã ảnh; ảnh tải qua CDN theo kích thước cần dùng.
 */
export const WALLPAPERS: Record<WallpaperName, string> = {
  lobby: '1677129667171-92abd8740fa3',
  campus: '1583373834259-46cc92173cb7',
  dorm: '1600787163038-1687eecc5d54',
  room: '1709805619372-40de3f158e83',
}

export const WALLPAPER_NAMES = Object.keys(WALLPAPERS) as WallpaperName[]

export function wallpaperUrl(name: WallpaperName, width: number) {
  return `https://images.unsplash.com/photo-${WALLPAPERS[name]}?auto=format&fit=crop&q=75&w=${width}`
}
