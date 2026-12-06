import type { SidebarNavigationItem } from '../../../common/types'
import type { GlobalSearchItem, GlobalSearchType } from '../api/global-search.api'

/** Bỏ dấu tiếng Việt và viết thường để so khớp "hoan tien" với "Hoàn tiền". */
export function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

/** Một trang trong menu, kèm tên nhóm cha để hiện dòng phụ. */
export type PageEntry = { item: SidebarNavigationItem; parent?: SidebarNavigationItem }

/** Trải phẳng menu (đã lọc quyền) thành danh sách trang có thể mở. */
export function flattenPages(items: SidebarNavigationItem[]): PageEntry[] {
  return items.flatMap((item) =>
    item.children?.length
      ? item.children.map((child) => ({ item: child, parent: item }))
      : [{ item }],
  )
}

/** Phần đầu của dòng phụ (backend ghép bằng " · "), dùng làm mã để lọc trang danh sách. */
const firstPart = (value: string | null) => value?.split(' · ')[0] ?? ''

/** Trang danh sách của từng nhóm (dùng cho "Xem tất cả"). */
export const GROUP_LIST_PATH: Record<GlobalSearchType, string> = {
  students: '/students',
  rooms: '/facilities/rooms',
  receivables: '/payments',
  roomTransfers: '/requests/room-transfers',
  roomCheckouts: '/requests/room-checkouts',
  maintenance: '/requests/support-maintenance',
  iotDevices: '/iot-devices',
}

/** Đường dẫn mở một kết quả: yêu cầu mở thẳng chi tiết (?id=), nhóm khác lọc danh sách theo mã (?q=). */
export function itemPath(type: GlobalSearchType, item: GlobalSearchItem) {
  const list = GROUP_LIST_PATH[type]
  const query = (key: string, value: string) => `${list}?${key}=${encodeURIComponent(value)}`
  switch (type) {
    case 'students':
    case 'iotDevices':
      return query('q', firstPart(item.subtitle) || item.title)
    case 'rooms':
      return query('q', item.title)
    case 'receivables':
      return query('q', item.id)
    default:
      return query('id', item.id)
  }
}

/** Đường dẫn "Xem tất cả": trang danh sách với từ khóa điền sẵn. */
export function viewAllPath(type: GlobalSearchType, keyword: string) {
  return `${GROUP_LIST_PATH[type]}?q=${encodeURIComponent(keyword)}`
}

/** Màu nhãn trạng thái theo nghĩa (thành công / chờ / lỗi). */
export function statusTone(status: string) {
  const key = status.toLowerCase()
  if (['paid', 'approved', 'completed', 'repaired', 'online', 'active'].includes(key))
    return 'soft-success'
  if (['overdue', 'rejected', 'offline', 'expired'].includes(key)) return 'soft-danger'
  if (['pending', 'unpaid', 'warning', 'awaiting_settlement', 'reopened'].includes(key))
    return 'soft-warning'
  return 'soft-secondary'
}

const RECENT_KEY = 'global-search:recent'
const RECENT_LIMIT = 5

/** Lịch sử tìm kiếm gần đây (lưu trên trình duyệt). */
export const recentSearches = {
  read(): string[] {
    try {
      const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as unknown
      return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
    } catch {
      return []
    }
  },
  add(keyword: string) {
    const next = [keyword, ...this.read().filter((item) => item !== keyword)].slice(0, RECENT_LIMIT)
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {
      /* Lưu lịch sử là tùy chọn. */
    }
    return next
  },
  clear() {
    try {
      localStorage.removeItem(RECENT_KEY)
    } catch {
      /* Lưu lịch sử là tùy chọn. */
    }
    return []
  },
}
