/** Định dạng tiền VND theo kiểu Việt Nam, ví dụ 42.000 ₫. */
export const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)
