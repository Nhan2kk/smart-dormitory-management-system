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
