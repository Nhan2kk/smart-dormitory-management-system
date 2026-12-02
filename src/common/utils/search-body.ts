/**
 * Body JSON cho các API tìm kiếm phân trang (`.../searchRequest`).
 *
 * Bỏ các khóa có giá trị `undefined` trước khi áp mặc định: nếu không, `{ page: 0, ...query }` với
 * `query.page === undefined` sẽ đè mất `page` mặc định, JSON bỏ hẳn trường và server trả 500.
 */
export function searchBody(query: object, defaultSize = 10) {
  const defined = Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined),
  )
  return JSON.stringify({ page: 0, size: defaultSize, ...defined })
}

/**
 * Body JSON cho các API đọc dữ liệu dạng POST (trước đây là GET + query string).
 *
 * Bỏ `undefined`, `null` và chuỗi rỗng, giống cách query string cũ chỉ gửi bộ lọc có giá trị;
 * số `0` vẫn được giữ. Trường nào vắng mặt thì server dùng mặc định (page 0, size 10).
 */
export function filterBody(query: object = {}) {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(query).filter(
        ([, value]) => value !== undefined && value !== null && value !== '',
      ),
    ),
  )
}

/** Tham số sắp xếp theo cột gửi kèm API danh sách (`sortBy` là khóa cột của bảng). */
export type ListSortQuery = { sortBy?: string; sortDirection?: 'asc' | 'desc' }

/** Đổi trạng thái sắp xếp của DataTable thành tham số `sortBy`/`sortDirection` cho API. */
export function sortQuery(sort: { key: string; order: 'asc' | 'desc' } | null): ListSortQuery {
  return sort ? { sortBy: sort.key, sortDirection: sort.order } : {}
}
