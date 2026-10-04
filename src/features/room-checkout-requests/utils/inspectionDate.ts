const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** Ngày kiểm tra hợp lệ: từ hôm nay đến TRƯỚC ngày dự kiến trả phòng. */
export function getInspectionDateRange(expectedCheckoutDate: string) {
  const max = new Date(`${expectedCheckoutDate}T00:00:00`)
  max.setDate(max.getDate() - 1)
  return { min: toIso(new Date()), max: toIso(max) }
}
