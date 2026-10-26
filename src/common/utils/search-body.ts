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
